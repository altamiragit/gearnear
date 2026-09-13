using System.Text.Json;
using System.Data;
using System.Data.Common;
using GearNear.Admin.Contracts;
using GearNear.Admin.Domain;
using GearNear.Shared.Common;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Admin.Infrastructure;

public sealed class AdminService(AdminDbContext db) : IAdminService
{
    /// <summary>
    /// Values chk_disputes_status permits. A status straight from the request body would
    /// otherwise reach Postgres and come back as a 500 rather than a rejected request.
    /// </summary>
    private static readonly string[] DisputeStatuses =
        ["open", "under_review", "resolved_renter", "resolved_supplier", "resolved_split", "escalated"];

    /// <summary>
    /// Stages an audit entry. Deliberately not saved here — it is written by the caller's
    /// own SaveChanges so the action and its audit record commit together, and an entry
    /// can never survive a change that was rolled back.
    /// </summary>
    private void StageAudit(
        Guid actorId, string action, string entityType,
        Guid? entityId, string? entityKey, object? oldValue, object? newValue)
    {
        db.AuditLogs.Add(new AuditLog
        {
            Id         = Guid.NewGuid(),
            ActorId    = actorId,
            Action     = action,
            EntityType = entityType,
            EntityId   = entityId,
            EntityKey  = entityKey,
            OldValue   = oldValue is null ? null : JsonSerializer.Serialize(oldValue),
            NewValue   = newValue is null ? null : JsonSerializer.Serialize(newValue),
            CreatedAt  = DateTime.UtcNow
            // IpAddress/UserAgent are left null: capturing them needs the HttpContext,
            // which this service does not take. The columns accept null.
        });
    }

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
                    (SELECT COALESCE(SUM(total_rental_amount),0) FROM booking.bookings
                      WHERE status IN ('active','delivery_scheduled','in_transit','delivered',
                                       'pickup_scheduled','returned','completed')) AS total_revenue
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
                       -- Matches what login enforces. Reading email_verified_at here showed
                       -- every self-registered account as Disabled while it signed in fine.
                       u.suspended_at IS NULL AS is_active,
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

    public async Task SetUserActiveAsync(Guid userId, Guid adminId, bool isActive, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        bool wasActive;
        try
        {
            using var readCmd = conn.CreateCommand();
            readCmd.CommandText = "SELECT suspended_at IS NULL FROM identity.users WHERE id = @userId";
            AddParam(readCmd, "userId", userId);
            var current = await readCmd.ExecuteScalarAsync(ct)
                ?? throw new InvalidOperationException($"User {userId} not found.");
            wasActive = (bool)current;

            using var cmd = conn.CreateCommand();
            // suspended_at, because that is the column LoginAsync actually enforces.
            // This previously wrote email_verified_at, which login ignores entirely —
            // so disabling an account did nothing and the user kept signing in.
            cmd.CommandText = isActive
                ? "UPDATE identity.users SET suspended_at = NULL, updated_at = NOW() WHERE id = @userId"
                : "UPDATE identity.users SET suspended_at = COALESCE(suspended_at, NOW()), updated_at = NOW() WHERE id = @userId";
            AddParam(cmd, "userId", userId);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        finally { await conn.CloseAsync(); }

        StageAudit(adminId, isActive ? "user.enabled" : "user.disabled", "user", userId, null,
            new { isActive = wasActive }, new { isActive });
        await db.SaveChangesAsync(ct);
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

    public async Task<Guid> CreateDisputeAsync(
        Guid bookingId, Guid openedBy, string reason, Guid? damageClaimId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("A dispute needs a reason.");

        var dispute = new Dispute
        {
            Id            = Guid.NewGuid(),
            BookingId     = bookingId,
            OpenedBy      = openedBy,
            Reason        = reason.Trim(),
            Status        = "open",
            DamageClaimId = damageClaimId,
            CreatedAt     = DateTime.UtcNow,
            UpdatedAt     = DateTime.UtcNow
        };
        db.Disputes.Add(dispute);

        StageAudit(openedBy, "dispute.opened", "dispute", dispute.Id, null,
            null, new { bookingId, reason = dispute.Reason });

        await db.SaveChangesAsync(ct);
        return dispute.Id;
    }

    public async Task ResolveDisputeAsync(
        Guid disputeId, Guid adminId, ResolveDisputeDto dto, CancellationToken ct = default)
    {
        if (!DisputeStatuses.Contains(dto.Status))
            throw new ArgumentException(
                $"'{dto.Status}' is not a valid dispute status. Expected one of: {string.Join(", ", DisputeStatuses)}.");

        var dispute = await db.Disputes.FirstOrDefaultAsync(d => d.Id == disputeId, ct)
            ?? throw new InvalidOperationException("Dispute not found.");

        var before = new { status = dispute.Status, resolutionNote = dispute.ResolutionNote };

        dispute.Status         = dto.Status;
        dispute.ResolutionNote = dto.ResolutionNote;
        dispute.ResolvedBy     = adminId;
        dispute.ResolvedAt     = DateTime.UtcNow;
        dispute.UpdatedAt      = DateTime.UtcNow;

        StageAudit(adminId, "dispute.resolved", "dispute", dispute.Id, null,
            before, new { status = dispute.Status, resolutionNote = dispute.ResolutionNote });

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

        var before = flag.IsEnabled;
        flag.IsEnabled = isEnabled;
        flag.UpdatedBy = adminId;
        flag.UpdatedAt = DateTime.UtcNow;

        StageAudit(adminId, "flag.toggled", "feature_flag", null, key,
            new { isEnabled = before }, new { isEnabled });

        await db.SaveChangesAsync(ct);
    }

    public async Task UpsertFeatureFlagAsync(
        string key, Guid adminId, bool isEnabled, string? description, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(key))
            throw new ArgumentException("A feature flag needs a key.");
        key = key.Trim();

        var flag = await db.FeatureFlags.FirstOrDefaultAsync(f => f.Key == key, ct);
        if (flag is null)
        {
            db.FeatureFlags.Add(new FeatureFlag
                { Key = key, IsEnabled = isEnabled, Description = description, UpdatedBy = adminId, UpdatedAt = DateTime.UtcNow });

            StageAudit(adminId, "flag.created", "feature_flag", null, key,
                null, new { isEnabled, description });
        }
        else
        {
            var before = new { isEnabled = flag.IsEnabled, description = flag.Description };

            flag.IsEnabled   = isEnabled;
            flag.Description = description ?? flag.Description;
            flag.UpdatedBy   = adminId;
            flag.UpdatedAt   = DateTime.UtcNow;

            StageAudit(adminId, "flag.updated", "feature_flag", null, key,
                before, new { isEnabled = flag.IsEnabled, description = flag.Description });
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
                SELECT a.id, u.full_name, a.action, a.entity_type, a.entity_key, a.entity_id, a.created_at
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
                    reader.IsDBNull(5) ? null : reader.GetGuid(5),
                    reader.GetDateTime(6)));
            }
        }
        finally { await conn.CloseAsync(); }
        return new PagedResult<AuditLogDto>(results, total, page, pageSize);
    }
}
