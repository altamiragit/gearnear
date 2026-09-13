using System.Data;
using System.Data.Common;
using GearNear.Admin.Contracts;
using GearNear.Admin.Domain;
using GearNear.Shared.Common;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Admin.Infrastructure;

public sealed class AdminService(AdminDbContext db) : IAdminService
{
    // dbType is required for a NULL value: Postgres cannot infer the type of an
    // untyped null and fails the whole statement with "could not determine data type".
    private static void AddParam(DbCommand cmd, string name, object value, DbType? dbType = null)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value;
        if (dbType.HasValue) p.DbType = dbType.Value;
        cmd.Parameters.Add(p);
    }
    public async Task<PlatformStatsDto> GetStatsAsync(CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT
                    (SELECT COUNT(*) FROM identity.users) AS total_users,
                    (SELECT COUNT(*) FROM identity.supplier_profiles) AS total_suppliers,
                    (SELECT COUNT(*) FROM catalog.items WHERE deleted_at IS NULL AND is_active) AS total_items,
                    (SELECT COUNT(*) FROM booking.bookings WHERE status IN ('confirmed','active','in_transit')) AS active_bookings,
                    (SELECT COUNT(*) FROM admin.disputes WHERE status NOT IN ('resolved_renter','resolved_supplier','resolved_split')) AS open_disputes,
                    (SELECT COALESCE(SUM(total_rental_amount),0) FROM booking.bookings WHERE status = 'completed') AS total_revenue
                """;
            using var r = await cmd.ExecuteReaderAsync(ct);
            await r.ReadAsync(ct);
            return new PlatformStatsDto(
                r.GetInt32(0), r.GetInt32(1), r.GetInt32(2),
                r.GetInt32(3), r.GetInt32(4), r.GetDecimal(5));
        }
        finally { await conn.CloseAsync(); }
    }

    public async Task<PagedResult<AdminUserDto>> GetUsersAsync(
        int page, int pageSize, string? role, string? search, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        var results = new List<AdminUserDto>();
        int total = 0;
        try
        {
            using var countCmd = conn.CreateCommand();
            countCmd.CommandText = $"""
                SELECT COUNT(DISTINCT u.id)
                FROM identity.users u
                LEFT JOIN identity.user_role_assignments ra ON ra.user_id = u.id
                LEFT JOIN identity.roles r ON r.id = ra.role_id
                {UserWhere}
                """;
            AddUserFilters(countCmd, role, search);
            total = Convert.ToInt32(await countCmd.ExecuteScalarAsync(ct));

            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT u.id, u.email, u.full_name,
                       COALESCE(r.name, 'renter') AS role,
                       u.email_verified_at IS NOT NULL AS is_active,
                       u.created_at,
                       (SELECT COUNT(*) FROM booking.bookings b WHERE b.renter_id = u.id) AS booking_count
                FROM identity.users u
                LEFT JOIN identity.user_role_assignments ra ON ra.user_id = u.id
                LEFT JOIN identity.roles r ON r.id = ra.role_id
                {UserWhere}
                ORDER BY u.created_at DESC
                LIMIT @take OFFSET @skip
                """;
            AddUserFilters(cmd, role, search);
            AddParam(cmd, "take", pageSize);
            AddParam(cmd, "skip", (page - 1) * pageSize);
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                results.Add(new AdminUserDto(
                    reader.GetGuid(0), reader.GetString(1), reader.GetString(2),
                    reader.GetString(3), reader.GetBoolean(4),
                    reader.GetDateTime(5), Convert.ToInt32(reader.GetValue(6))));
            }
        }
        finally { await conn.CloseAsync(); }
        return new PagedResult<AdminUserDto>(results, total, page, pageSize);
    }

    /// <summary>
    /// Both filters come from the query string. One parameterised predicate serves the
    /// filtered and unfiltered cases, so no caller input is ever concatenated into SQL.
    /// </summary>
    private const string UserWhere = """
        WHERE (@role IS NULL OR r.name = @role)
          AND (@search IS NULL OR u.email ILIKE '%' || @search || '%'
                               OR u.full_name ILIKE '%' || @search || '%')
        """;

    private static void AddUserFilters(DbCommand cmd, string? role, string? search)
    {
        AddParam(cmd, "role", role is null ? DBNull.Value : role, DbType.String);
        AddParam(cmd, "search", search is null ? DBNull.Value : search, DbType.String);
    }

    public async Task SetUserActiveAsync(Guid userId, bool isActive, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            // Verify/nullify email to enable/disable login via B2C-like flow
            cmd.CommandText = isActive
                ? "UPDATE identity.users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = @userId"
                : "UPDATE identity.users SET email_verified_at = NULL WHERE id = @userId";
            AddParam(cmd, "userId", userId);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        finally { await conn.CloseAsync(); }
    }

    public async Task<PagedResult<AdminDisputeDto>> GetDisputesAsync(
        int page, int pageSize, string? status, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        var results = new List<AdminDisputeDto>();
        int total = 0;
        try
        {
            // Parameterised rather than quote-escaped: doubling quotes happens to work
            // here but is the wrong defence, and it only takes one caller forgetting it.
            const string statusFilter = "AND (@status IS NULL OR d.status = @status)";
            object statusParam = status is null ? DBNull.Value : status;

            using var countCmd = conn.CreateCommand();
            countCmd.CommandText = $"SELECT COUNT(*) FROM admin.disputes d WHERE 1=1 {statusFilter}";
            AddParam(countCmd, "status", statusParam, DbType.String);
            total = Convert.ToInt32(await countCmd.ExecuteScalarAsync(ct));

            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT d.id, d.booking_id, b.reference, u.full_name,
                       d.reason, d.status, d.resolution_note, d.created_at, d.updated_at
                FROM admin.disputes d
                JOIN booking.bookings b ON b.id = d.booking_id
                JOIN identity.users u ON u.id = d.opened_by
                WHERE 1=1 {statusFilter}
                ORDER BY d.created_at DESC
                LIMIT @take OFFSET @skip
                """;
            AddParam(cmd, "status", statusParam, DbType.String);
            AddParam(cmd, "take", pageSize);
            AddParam(cmd, "skip", (page - 1) * pageSize);
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                results.Add(new AdminDisputeDto(
                    reader.GetGuid(0), reader.GetGuid(1), reader.GetString(2),
                    reader.GetString(3), reader.GetString(4), reader.GetString(5),
                    reader.IsDBNull(6) ? null : reader.GetString(6),
                    reader.GetDateTime(7), reader.GetDateTime(8)));
            }
        }
        finally { await conn.CloseAsync(); }
        return new PagedResult<AdminDisputeDto>(results, total, page, pageSize);
    }

    public async Task ResolveDisputeAsync(
        Guid disputeId, Guid adminId, ResolveDisputeDto dto, CancellationToken ct = default)
    {
        var dispute = await db.Disputes.FirstOrDefaultAsync(d => d.Id == disputeId, ct)
            ?? throw new InvalidOperationException("Dispute not found.");
        dispute.Status         = dto.Status;
        dispute.ResolutionNote = dto.ResolutionNote;
        dispute.ResolvedBy     = adminId;
        dispute.ResolvedAt     = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<FeatureFlagDto>> GetFeatureFlagsAsync(CancellationToken ct = default)
        => await db.FeatureFlags
            .OrderBy(f => f.Key)
            .Select(f => new FeatureFlagDto(f.Key, f.IsEnabled, f.Description, f.UpdatedAt))
            .ToListAsync(ct);

    public async Task ToggleFeatureFlagAsync(
        string key, Guid adminId, bool isEnabled, CancellationToken ct = default)
    {
        var flag = await db.FeatureFlags.FirstOrDefaultAsync(f => f.Key == key, ct)
            ?? throw new InvalidOperationException("Flag not found.");
        flag.IsEnabled = isEnabled;
        flag.UpdatedBy = adminId;
        await db.SaveChangesAsync(ct);
    }

    public async Task UpsertFeatureFlagAsync(
        string key, Guid adminId, bool isEnabled, string? description, CancellationToken ct = default)
    {
        var flag = await db.FeatureFlags.FirstOrDefaultAsync(f => f.Key == key, ct);
        if (flag is null)
        {
            db.FeatureFlags.Add(new FeatureFlag
                { Key = key, IsEnabled = isEnabled, Description = description, UpdatedBy = adminId, UpdatedAt = DateTime.UtcNow });
        }
        else
        {
            flag.IsEnabled   = isEnabled;
            flag.Description = description ?? flag.Description;
            flag.UpdatedBy   = adminId;
        }
        await db.SaveChangesAsync(ct);
    }

    public async Task<PagedResult<AuditLogDto>> GetAuditLogAsync(
        int page, int pageSize, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        var results = new List<AuditLogDto>();
        int total = 0;
        try
        {
            using var countCmd = conn.CreateCommand();
            countCmd.CommandText = "SELECT COUNT(*) FROM admin.audit_log";
            total = Convert.ToInt32(await countCmd.ExecuteScalarAsync(ct));

            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT a.id, u.full_name, a.action, a.entity_type, a.entity_key, a.created_at
                FROM admin.audit_log a
                LEFT JOIN identity.users u ON u.id = a.actor_id
                ORDER BY a.created_at DESC
                LIMIT {pageSize} OFFSET {(page - 1) * pageSize}
                """;
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                results.Add(new AuditLogDto(
                    reader.GetGuid(0),
                    reader.IsDBNull(1) ? "System" : reader.GetString(1),
                    reader.GetString(2), reader.GetString(3),
                    reader.IsDBNull(4) ? null : reader.GetString(4),
                    reader.GetDateTime(5)));
            }
        }
        finally { await conn.CloseAsync(); }
        return new PagedResult<AuditLogDto>(results, total, page, pageSize);
    }
}
