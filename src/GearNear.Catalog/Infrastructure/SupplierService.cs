using System.Data;
using System.Data.Common;
using GearNear.Catalog.Contracts;
using GearNear.Catalog.Domain;
using GearNear.Shared.Common;
using GearNear.Shared.Storage;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Catalog.Infrastructure;

public sealed class SupplierService(CatalogDbContext db, IFileStorage fileStorage) : ISupplierService
{
    /// <summary>
    /// Statuses a booking reaches only once payment has been taken. Revenue counts these,
    /// not just 'completed' — a supplier with paid rentals in progress has earned that money
    /// and should not see a zero on their dashboard.
    /// </summary>
    private const string EarnedStatuses =
        "('active','delivery_scheduled','in_transit','delivered','pickup_scheduled','returned','completed')";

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

    // JWT subject is user_id; items/bookings key off supplier_profiles.id
    public async Task<Guid> GetProfileIdAsync(Guid userId, CancellationToken ct = default)
    {
        var profile = await db.SupplierProfiles
            .FirstOrDefaultAsync(sp => sp.UserId == userId, ct)
            ?? throw new InvalidOperationException("Supplier profile not found.");
        return profile.Id;
    }

    public async Task<SupplierStatsDto> GetStatsAsync(Guid userId, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);

        var totalListings  = await db.Items.CountAsync(i => i.SupplierId == profileId && i.DeletedAt == null, ct);
        var activeListings = await db.Items.CountAsync(i => i.SupplierId == profileId && i.DeletedAt == null && i.IsActive, ct);

        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        int pendingBookings = 0, activeBookings = 0;
        decimal totalRevenue = 0, monthRevenue = 0;
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT
                    COUNT(*) FILTER (WHERE status IN ('draft','pending_payment')) AS pending,
                    COUNT(*) FILTER (WHERE status IN ('confirmed','active','in_transit')) AS active_b,
                    COALESCE(SUM(total_rental_amount) FILTER (WHERE status IN {EarnedStatuses}), 0) AS total_rev,
                    COALESCE(SUM(total_rental_amount) FILTER (WHERE status IN {EarnedStatuses}
                        AND created_at >= date_trunc('month', NOW())), 0) AS month_rev
                FROM booking.bookings
                WHERE supplier_id = @supplierId
                """;
            AddParam(cmd, "supplierId", profileId);
            using var r = await cmd.ExecuteReaderAsync(ct);
            if (await r.ReadAsync(ct))
            {
                pendingBookings = r.GetInt32(0);
                activeBookings  = r.GetInt32(1);
                totalRevenue    = r.GetDecimal(2);
                monthRevenue    = r.GetDecimal(3);
            }
        }
        finally { await conn.CloseAsync(); }

        var profile = await db.SupplierProfiles.FirstOrDefaultAsync(sp => sp.Id == profileId, ct);
        return new SupplierStatsDto(
            totalListings, activeListings, pendingBookings, activeBookings,
            totalRevenue, monthRevenue, null, 0);
    }

    public async Task<PagedResult<ItemSummaryDto>> GetListingsAsync(
        Guid userId, int page, int pageSize, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);

        var query = db.Items
            .Include(i => i.Photos)
            .Where(i => i.SupplierId == profileId && i.DeletedAt == null);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(i => i.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var dtos = items.Select(i => new ItemSummaryDto(
            i.Id, i.Title, i.DailyRate, i.DepositAmount, i.BookingType,
            i.AvgRating, i.ReviewCount,
            i.Photos.FirstOrDefault(p => p.IsPrimary)?.Url
                ?? i.Photos.OrderBy(p => p.DisplayOrder).FirstOrDefault()?.Url,
            i.CityId, i.CategoryId, i.SupplierId, i.IsActive)).ToList();

        return new PagedResult<ItemSummaryDto>(dtos, total, page, pageSize);
    }

    public async Task<Guid> CreateListingAsync(Guid userId, CreateItemDto dto, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        var item = new Item
        {
            Id            = Guid.NewGuid(),
            SupplierId    = profileId,
            Title         = dto.Title,
            Description   = dto.Description,
            // specs is NOT NULL with a '{}' default, but EF writes every mapped column
            // explicitly, so a null here overrides the default and fails the insert.
            Specs         = string.IsNullOrWhiteSpace(dto.Specs) ? "{}" : dto.Specs,
            DailyRate     = dto.DailyRate,
            DepositAmount = dto.DepositAmount,
            BufferDays    = dto.BufferDays,
            BookingType   = dto.BookingType,
            CityId        = dto.CityId,
            CategoryId    = dto.CategoryId,
            IsActive      = true,
            CreatedAt     = DateTime.UtcNow,
            UpdatedAt     = DateTime.UtcNow,
        };
        db.Items.Add(item);
        await db.SaveChangesAsync(ct);
        return item.Id;
    }

    public async Task ToggleListingActiveAsync(
        Guid userId, Guid itemId, bool isActive, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        var item = await db.Items
            .FirstOrDefaultAsync(i => i.Id == itemId && i.SupplierId == profileId, ct)
            ?? throw new InvalidOperationException("Item not found.");
        item.IsActive  = isActive;
        item.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<PagedResult<SupplierBookingDto>> GetBookingsAsync(
        Guid userId, int page, int pageSize, string? status, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);

        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        var results = new List<SupplierBookingDto>();
        int total = 0;
        try
        {
            // status arrives from the query string. Parameterised, not interpolated:
            // the NULL-check form lets one statement serve both the filtered and
            // unfiltered cases without concatenating caller input into SQL.
            const string statusFilter = "AND (@status IS NULL OR b.status = @status)";
            object statusParam = status is null ? DBNull.Value : status;

            using var countCmd = conn.CreateCommand();
            countCmd.CommandText = $"""
                SELECT COUNT(*) FROM booking.bookings b
                WHERE b.supplier_id = @supplierId
                {statusFilter}
                """;
            AddParam(countCmd, "supplierId", profileId);
            AddParam(countCmd, "status", statusParam, DbType.String);
            total = Convert.ToInt32(await countCmd.ExecuteScalarAsync(ct));

            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT b.id, b.reference, b.status,
                       u.full_name,
                       (SELECT bi.item_title_snapshot FROM booking.booking_items bi
                        WHERE bi.booking_id = b.id LIMIT 1) AS item_title,
                       b.rental_start, b.rental_end, b.total_rental_amount, b.created_at
                FROM booking.bookings b
                JOIN identity.users u ON u.id = b.renter_id
                WHERE b.supplier_id = @supplierId
                {statusFilter}
                ORDER BY b.created_at DESC
                LIMIT @take OFFSET @skip
                """;
            AddParam(cmd, "supplierId", profileId);
            AddParam(cmd, "status", statusParam, DbType.String);
            AddParam(cmd, "take", pageSize);
            AddParam(cmd, "skip", (page - 1) * pageSize);
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                results.Add(new SupplierBookingDto(
                    reader.GetGuid(0), reader.GetString(1), reader.GetString(2),
                    reader.GetString(3),
                    reader.IsDBNull(4) ? "(unknown)" : reader.GetString(4),
                    DateOnly.FromDateTime(reader.GetDateTime(5)),
                    DateOnly.FromDateTime(reader.GetDateTime(6)),
                    reader.GetDecimal(7), reader.GetDateTime(8)));
            }
        }
        finally { await conn.CloseAsync(); }

        return new PagedResult<SupplierBookingDto>(results, total, page, pageSize);
    }

    public async Task ConfirmBookingAsync(Guid userId, Guid bookingId, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        await SetBookingStatusAsync(profileId, bookingId, "confirmed", ct);
    }

    public async Task DeclineBookingAsync(Guid userId, Guid bookingId, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        await SetBookingStatusAsync(profileId, bookingId, "cancelled", ct);
    }

    private async Task SetBookingStatusAsync(Guid profileId, Guid bookingId, string newStatus, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                UPDATE booking.bookings
                SET status = @newStatus, updated_at = NOW()
                WHERE id = @bookingId AND supplier_id = @supplierId
                """;
            AddParam(cmd, "newStatus", newStatus);
            AddParam(cmd, "bookingId", bookingId);
            AddParam(cmd, "supplierId", profileId);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        finally { await conn.CloseAsync(); }
    }

    public async Task<IReadOnlyList<ItemPhotoDto>> GetPhotosAsync(
        Guid userId, Guid itemId, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        var photos = await db.ItemPhotos
            .Where(p => p.ItemId == itemId)
            .OrderBy(p => p.DisplayOrder)
            .ToListAsync(ct);

        // Ensure item belongs to this supplier
        var item = await db.Items.AsNoTracking()
            .FirstOrDefaultAsync(i => i.Id == itemId && i.SupplierId == profileId, ct)
            ?? throw new InvalidOperationException("Item not found.");

        return photos.Select(p => new ItemPhotoDto(
            p.Id, p.ItemId, p.Url, p.DisplayOrder, p.IsPrimary, p.CreatedAt)).ToList();
    }

    public async Task<ItemPhotoDto> AddPhotoAsync(
        Guid userId, Guid itemId, Stream content, string fileName, string contentType, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        var item = await db.Items
            .Include(i => i.Photos)
            .FirstOrDefaultAsync(i => i.Id == itemId && i.SupplierId == profileId, ct)
            ?? throw new InvalidOperationException("Item not found.");

        var path = await fileStorage.StoreAsync(content, fileName, contentType, ct);
        var url = fileStorage.GetPublicUrl(path);

        var nextOrder = (short)(item.Photos.Any() ? item.Photos.Max(p => p.DisplayOrder) + 1 : 0);
        var isPrimary = !item.Photos.Any(p => p.IsPrimary);

        var photo = new ItemPhoto
        {
            Id = Guid.NewGuid(),
            ItemId = itemId,
            Url = url,
            DisplayOrder = (short)nextOrder,
            IsPrimary = isPrimary,
            CreatedAt = DateTime.UtcNow,
        };

        db.ItemPhotos.Add(photo);
        await db.SaveChangesAsync(ct);

        return new ItemPhotoDto(photo.Id, photo.ItemId, photo.Url, photo.DisplayOrder, photo.IsPrimary, photo.CreatedAt);
    }

    public async Task DeletePhotoAsync(
        Guid userId, Guid itemId, Guid photoId, CancellationToken ct = default)
    {
        var profileId = await GetProfileIdAsync(userId, ct);
        var item = await db.Items
            .Include(i => i.Photos)
            .FirstOrDefaultAsync(i => i.Id == itemId && i.SupplierId == profileId, ct)
            ?? throw new InvalidOperationException("Item not found.");

        var photo = item.Photos.FirstOrDefault(p => p.Id == photoId)
            ?? throw new InvalidOperationException("Photo not found.");

        var wasPrimary = photo.IsPrimary;
        db.ItemPhotos.Remove(photo);
        await db.SaveChangesAsync(ct);

        // Promote next photo to primary if deleted one was primary
        if (wasPrimary)
        {
            var next = await db.ItemPhotos
                .Where(p => p.ItemId == itemId)
                .OrderBy(p => p.DisplayOrder)
                .FirstOrDefaultAsync(ct);
            if (next is not null)
            {
                next.IsPrimary = true;
                await db.SaveChangesAsync(ct);
            }
        }
    }
}
