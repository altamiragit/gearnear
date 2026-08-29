namespace GearNear.Logistics.Domain;

// Maps logistics.deliveries (see db/migrations/007_logistics.sql).
// Column names are derived by UseSnakeCaseNamingConvention() — no explicit
// HasColumnName needed except for the jsonb type on address_snapshot.
public class Delivery
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid? DriverId { get; set; }
    public Guid? SlotTemplateId { get; set; }

    // 'delivery' | 'pickup'
    public string Type { get; set; } = null!;

    // 'unassigned' | 'assigned' | 'in_transit' | 'completed' | 'failed'
    public string Status { get; set; } = "unassigned";

    public DateOnly? ScheduledDate { get; set; }
    public TimeOnly? ScheduledWindowStart { get; set; }
    public TimeOnly? ScheduledWindowEnd { get; set; }

    // jsonb — full address captured at dispatch; immutable after assignment
    public string AddressSnapshot { get; set; } = null!;

    public string? ProofPhotoUrl { get; set; }
    public string? DriverNotes { get; set; }
    public string? FailureReason { get; set; }

    public DateTime? CompletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
