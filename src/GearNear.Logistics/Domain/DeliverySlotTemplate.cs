namespace GearNear.Logistics.Domain;

// Maps logistics.delivery_slot_templates (see db/migrations/007_logistics.sql).
// Note: the table has no created_at column.
public class DeliverySlotTemplate
{
    public Guid Id { get; set; }
    public Guid SupplierId { get; set; }
    public string Label { get; set; } = null!;
    public TimeOnly SlotStart { get; set; }
    public TimeOnly SlotEnd { get; set; }
    /// <summary>Days from <see cref="OffsetReference"/> that this window applies to.</summary>
    public short DayOffset { get; set; }

    /// <summary>
    /// What DayOffset counts from: booking_start, booking_end or confirmation.
    /// Enforced by chk_slot_offset_reference.
    /// </summary>
    public string OffsetReference { get; set; } = SlotOffsetReference.BookingStart;

    public int MaxBookings { get; set; } = 5;
    public bool IsActive { get; set; } = true;
}

/// <summary>Values permitted by the chk_slot_offset_reference CHECK constraint.</summary>
public static class SlotOffsetReference
{
    public const string BookingStart = "booking_start";
    public const string BookingEnd   = "booking_end";
    public const string Confirmation = "confirmation";

    public static bool IsValid(string value) =>
        value is BookingStart or BookingEnd or Confirmation;
}
