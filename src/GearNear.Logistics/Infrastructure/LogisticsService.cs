using System.Data.Common;
using GearNear.Logistics.Contracts;
using GearNear.Logistics.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Logistics.Infrastructure;

public class LogisticsService(LogisticsDbContext db) : ILogisticsService
{
    public async Task<DeliveryDto> CreateDeliveryAsync(Guid bookingId, string deliveryType, DateTime scheduledAt, string addressSnapshot, CancellationToken ct = default)
    {
        var delivery = new Delivery
        {
            Id = Guid.NewGuid(),
            BookingId = bookingId,
            Type = deliveryType,
            Status = "unassigned",
            ScheduledDate = DateOnly.FromDateTime(scheduledAt),
            AddressSnapshot = addressSnapshot,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        db.Deliveries.Add(delivery);
        await db.SaveChangesAsync(ct);
        return ToDto(delivery);
    }

    public async Task<DeliveryDto> UpdateDeliveryStatusAsync(UpdateDeliveryStatusRequest request, CancellationToken ct = default)
    {
        var delivery = await db.Deliveries.FindAsync([request.DeliveryId], ct)
            ?? throw new KeyNotFoundException($"Delivery {request.DeliveryId} not found.");
        ApplyStatus(delivery, request.NewStatus, request.Notes, request.ProofPhotoUrl, request.FailureReason);
        await db.SaveChangesAsync(ct);
        return ToDto(delivery);
    }

    public async Task<IReadOnlyList<DeliveryDto>> GetBookingDeliveriesAsync(Guid bookingId, CancellationToken ct = default)
    {
        var deliveries = await db.Deliveries
            .Where(d => d.BookingId == bookingId)
            .OrderBy(d => d.ScheduledDate)
            .ToListAsync(ct);
        return deliveries.Select(ToDto).ToList();
    }

    public async Task RecordDriverLocationAsync(RecordLocationRequest request, CancellationToken ct = default)
    {
        var location = new DriverLocation
        {
            DriverId = request.DriverId,
            RecordedAt = DateTime.UtcNow,
            Lat = request.Lat,
            Lng = request.Lng
        };
        db.DriverLocations.Add(location);
        await db.SaveChangesAsync(ct);
    }

    public async Task<DriverLocationDto?> GetLatestDriverLocationAsync(Guid driverId, CancellationToken ct = default)
    {
        var location = await db.DriverLocations
            .Where(l => l.DriverId == driverId)
            .OrderByDescending(l => l.RecordedAt)
            .FirstOrDefaultAsync(ct);
        return location is null ? null : new DriverLocationDto(location.DriverId, location.Lat, location.Lng, location.RecordedAt);
    }

    public async Task<IReadOnlyList<SlotTemplateDto>> GetSupplierSlotsAsync(
        Guid supplierId, bool activeOnly = true, CancellationToken ct = default)
    {
        var slots = await db.DeliverySlotTemplates
            .Where(s => s.SupplierId == supplierId && (!activeOnly || s.IsActive))
            .OrderBy(s => s.DayOffset).ThenBy(s => s.SlotStart)
            .ToListAsync(ct);
        return slots.Select(ToDto).ToList();
    }

    public async Task<SlotTemplateDto> CreateSlotTemplateAsync(
        Guid supplierId, SaveSlotTemplateRequest request, CancellationToken ct = default)
    {
        Validate(request);

        var template = new DeliverySlotTemplate { Id = Guid.NewGuid(), SupplierId = supplierId };
        Apply(template, request);

        db.DeliverySlotTemplates.Add(template);
        await db.SaveChangesAsync(ct);
        return ToDto(template);
    }

    public async Task<SlotTemplateDto> UpdateSlotTemplateAsync(
        Guid supplierId, Guid templateId, SaveSlotTemplateRequest request, CancellationToken ct = default)
    {
        Validate(request);

        var template = await FindOwnedAsync(supplierId, templateId, ct);
        Apply(template, request);

        await db.SaveChangesAsync(ct);
        return ToDto(template);
    }

    public async Task DeleteSlotTemplateAsync(Guid supplierId, Guid templateId, CancellationToken ct = default)
    {
        var template = await FindOwnedAsync(supplierId, templateId, ct);
        db.DeliverySlotTemplates.Remove(template);
        await db.SaveChangesAsync(ct);
    }

    // Scoping the lookup by supplier means another supplier's template reads as
    // absent rather than forbidden, so ids cannot be probed.
    private async Task<DeliverySlotTemplate> FindOwnedAsync(Guid supplierId, Guid templateId, CancellationToken ct) =>
        await db.DeliverySlotTemplates
            .FirstOrDefaultAsync(s => s.Id == templateId && s.SupplierId == supplierId, ct)
        ?? throw new InvalidOperationException($"Slot template {templateId} not found.");

    // Mirrors chk_delivery_slot_templates_window, _max_bookings_positive and
    // chk_slot_offset_reference so a bad request is a 400, not a 500 from Postgres.
    private static void Validate(SaveSlotTemplateRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Label))
            throw new ArgumentException("Label is required.");
        if (r.SlotEnd <= r.SlotStart)
            throw new ArgumentException("Slot end must be after slot start.");
        if (r.MaxBookings <= 0)
            throw new ArgumentException("Max bookings must be greater than zero.");
        if (!SlotOffsetReference.IsValid(r.OffsetReference))
            throw new ArgumentException("Offset reference must be booking_start, booking_end or confirmation.");
    }

    private static void Apply(DeliverySlotTemplate t, SaveSlotTemplateRequest r)
    {
        t.Label           = r.Label.Trim();
        t.SlotStart       = r.SlotStart;
        t.SlotEnd         = r.SlotEnd;
        t.DayOffset       = r.DayOffset;
        t.OffsetReference = r.OffsetReference;
        t.MaxBookings     = r.MaxBookings;
        t.IsActive        = r.IsActive;
    }

    private static SlotTemplateDto ToDto(DeliverySlotTemplate s) => new(
        s.Id, s.SupplierId, s.Label, s.DayOffset, s.OffsetReference,
        s.SlotStart, s.SlotEnd, s.MaxBookings, s.IsActive);

    // -------------------------------------------------------------------
    // Driver portal

    public async Task<Guid?> ResolveDriverProfileIdAsync(Guid userId, CancellationToken ct = default)
    {
        var profile = await db.DriverProfiles
            .Where(p => p.UserId == userId && p.IsActive)
            .Select(p => (Guid?)p.Id)
            .FirstOrDefaultAsync(ct);
        return profile;
    }

    public async Task<IReadOnlyList<DriverDeliveryDto>> GetDriverDeliveriesAsync(Guid driverId, string? status, CancellationToken ct = default)
    {
        // "available" is a virtual status: the unassigned pool for this driver's supplier.
        if (status == "available")
        {
            var supplierId = await GetDriverSupplierIdAsync(driverId, ct);
            if (supplierId is null) return [];
            return await QueryDeliveriesAsync(
                "d.driver_id IS NULL AND d.status = 'unassigned' AND b.supplier_id = @supplier",
                [("@supplier", supplierId.Value)], ct);
        }

        var where = "d.driver_id = @driver";
        var parms = new List<(string, object)> { ("@driver", driverId) };
        if (!string.IsNullOrWhiteSpace(status))
        {
            where += " AND d.status = @status";
            parms.Add(("@status", status));
        }
        return await QueryDeliveriesAsync(where, parms, ct);
    }

    public async Task<DriverDeliveryDto?> GetDriverDeliveryByIdAsync(Guid driverId, Guid deliveryId, CancellationToken ct = default)
    {
        var rows = await QueryDeliveriesAsync(
            "d.id = @id AND (d.driver_id = @driver OR d.driver_id IS NULL)",
            [("@id", deliveryId), ("@driver", driverId)], ct);
        return rows.FirstOrDefault();
    }

    public async Task<DriverStatsDto> GetDriverStatsAsync(Guid driverId, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT
                    COUNT(*) FILTER (WHERE status = 'assigned' AND scheduled_date = CURRENT_DATE)      AS assigned_today,
                    COUNT(*) FILTER (WHERE status = 'in_transit')                                       AS in_transit,
                    COUNT(*) FILTER (WHERE status = 'completed' AND completed_at >= date_trunc('day', NOW())) AS completed_today,
                    COUNT(*) FILTER (WHERE status IN ('assigned', 'in_transit'))                        AS upcoming
                FROM logistics.deliveries
                WHERE driver_id = @driver
                """;
            AddParam(cmd, "@driver", driverId);
            using var r = await cmd.ExecuteReaderAsync(ct);
            if (await r.ReadAsync(ct))
                return new DriverStatsDto(
                    Convert.ToInt32(r.GetValue(0)), Convert.ToInt32(r.GetValue(1)),
                    Convert.ToInt32(r.GetValue(2)), Convert.ToInt32(r.GetValue(3)));
            return new DriverStatsDto(0, 0, 0, 0);
        }
        finally { await conn.CloseAsync(); }
    }

    public async Task<DeliveryDto> AdvanceDeliveryAsync(
        Guid driverId, Guid deliveryId, string action,
        string? notes, string? proofPhotoUrl, string? failureReason, CancellationToken ct = default)
    {
        var delivery = await db.Deliveries.FirstOrDefaultAsync(d => d.Id == deliveryId, ct)
            ?? throw new KeyNotFoundException($"Delivery {deliveryId} not found.");

        switch (action)
        {
            case "claim":
                if (delivery.DriverId is not null)
                    throw new InvalidOperationException("This delivery has already been claimed.");
                var supplierId = await GetDriverSupplierIdAsync(driverId, ct)
                    ?? throw new InvalidOperationException("Driver profile not found.");
                if (!await DeliveryBelongsToSupplierAsync(deliveryId, supplierId, ct))
                    throw new InvalidOperationException("This delivery is not available to you.");
                delivery.DriverId = driverId;
                delivery.Status = "assigned";
                break;

            case "start":
                RequireOwner(delivery, driverId);
                if (delivery.Status != "assigned")
                    throw new InvalidOperationException($"Cannot start a delivery in '{delivery.Status}' status.");
                delivery.Status = "in_transit";
                break;

            case "complete":
                RequireOwner(delivery, driverId);
                if (delivery.Status != "in_transit")
                    throw new InvalidOperationException($"Cannot complete a delivery in '{delivery.Status}' status.");
                delivery.Status = "completed";
                delivery.CompletedAt = DateTime.UtcNow;
                if (proofPhotoUrl is not null) delivery.ProofPhotoUrl = proofPhotoUrl;
                if (notes is not null) delivery.DriverNotes = notes;
                break;

            case "fail":
                RequireOwner(delivery, driverId);
                if (string.IsNullOrWhiteSpace(failureReason))
                    throw new InvalidOperationException("A failure reason is required.");
                delivery.Status = "failed";
                delivery.FailureReason = failureReason;
                if (notes is not null) delivery.DriverNotes = notes;
                break;

            default:
                throw new InvalidOperationException($"Unknown action '{action}'.");
        }

        delivery.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return ToDto(delivery);
    }

    // -------------------------------------------------------------------
    // Helpers

    private async Task<Guid?> GetDriverSupplierIdAsync(Guid driverId, CancellationToken ct) =>
        await db.DriverProfiles
            .Where(p => p.Id == driverId)
            .Select(p => (Guid?)p.SupplierId)
            .FirstOrDefaultAsync(ct);

    private async Task<bool> DeliveryBelongsToSupplierAsync(Guid deliveryId, Guid supplierId, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = """
                SELECT 1 FROM logistics.deliveries d
                JOIN booking.bookings b ON b.id = d.booking_id
                WHERE d.id = @id AND b.supplier_id = @supplier
                """;
            AddParam(cmd, "@id", deliveryId);
            AddParam(cmd, "@supplier", supplierId);
            return await cmd.ExecuteScalarAsync(ct) is not null;
        }
        finally { await conn.CloseAsync(); }
    }

    private async Task<List<DriverDeliveryDto>> QueryDeliveriesAsync(
        string whereClause, IReadOnlyList<(string Name, object Value)> parameters, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        var results = new List<DriverDeliveryDto>();
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = $"""
                SELECT d.id, d.booking_id, b.reference, d.type, d.status,
                       d.scheduled_date, d.scheduled_window_start, d.scheduled_window_end,
                       (SELECT bi.item_title_snapshot FROM booking.booking_items bi
                        WHERE bi.booking_id = b.id LIMIT 1) AS item_title,
                       u.full_name,
                       d.address_snapshot->>'name'      AS addr_name,
                       d.address_snapshot->>'line1'     AS addr_line1,
                       d.address_snapshot->>'line2'     AS addr_line2,
                       d.address_snapshot->>'city'      AS addr_city,
                       d.address_snapshot->>'postcode'  AS addr_postcode,
                       (d.address_snapshot->>'lat')::numeric AS addr_lat,
                       (d.address_snapshot->>'lng')::numeric AS addr_lng,
                       d.address_snapshot->>'instructions' AS addr_instructions,
                       d.driver_notes, d.proof_photo_url, d.failure_reason, d.completed_at
                FROM logistics.deliveries d
                JOIN booking.bookings b ON b.id = d.booking_id
                JOIN identity.users u   ON u.id = b.renter_id
                WHERE {whereClause}
                ORDER BY d.scheduled_date NULLS LAST, d.scheduled_window_start NULLS LAST, d.created_at
                """;
            foreach (var (name, value) in parameters) AddParam(cmd, name, value);

            using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                results.Add(new DriverDeliveryDto(
                    r.GetGuid(0),
                    r.GetGuid(1),
                    r.GetString(2),
                    r.GetString(3),
                    r.GetString(4),
                    r.IsDBNull(5) ? null : r.GetFieldValue<DateOnly>(5),
                    r.IsDBNull(6) ? null : r.GetFieldValue<TimeOnly>(6),
                    r.IsDBNull(7) ? null : r.GetFieldValue<TimeOnly>(7),
                    r.IsDBNull(8) ? "(item)" : r.GetString(8),
                    r.GetString(9),
                    r.IsDBNull(10) ? null : r.GetString(10),
                    r.IsDBNull(11) ? null : r.GetString(11),
                    r.IsDBNull(12) ? null : r.GetString(12),
                    r.IsDBNull(13) ? null : r.GetString(13),
                    r.IsDBNull(14) ? null : r.GetString(14),
                    r.IsDBNull(15) ? null : r.GetDecimal(15),
                    r.IsDBNull(16) ? null : r.GetDecimal(16),
                    r.IsDBNull(17) ? null : r.GetString(17),
                    r.IsDBNull(18) ? null : r.GetString(18),
                    r.IsDBNull(19) ? null : r.GetString(19),
                    r.IsDBNull(20) ? null : r.GetString(20),
                    r.IsDBNull(21) ? null : r.GetDateTime(21)));
        }
        finally { await conn.CloseAsync(); }
        return results;
    }

    private static void RequireOwner(Delivery delivery, Guid driverId)
    {
        if (delivery.DriverId != driverId)
            throw new InvalidOperationException("This delivery is not assigned to you.");
    }

    private static void ApplyStatus(Delivery delivery, string newStatus, string? notes, string? proofPhotoUrl, string? failureReason)
    {
        delivery.Status = newStatus;
        if (notes is not null) delivery.DriverNotes = notes;
        if (proofPhotoUrl is not null) delivery.ProofPhotoUrl = proofPhotoUrl;
        if (failureReason is not null) delivery.FailureReason = failureReason;
        if (newStatus == "completed") delivery.CompletedAt = DateTime.UtcNow;
        delivery.UpdatedAt = DateTime.UtcNow;
    }

    private static void AddParam(DbCommand cmd, string name, object value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value;
        cmd.Parameters.Add(p);
    }

    private static DeliveryDto ToDto(Delivery d) =>
        new(d.Id, d.BookingId, d.DriverId, d.Type, d.Status,
            d.ScheduledDate, d.ScheduledWindowStart, d.ScheduledWindowEnd,
            d.AddressSnapshot, d.ProofPhotoUrl, d.DriverNotes, d.FailureReason, d.CompletedAt);
}
