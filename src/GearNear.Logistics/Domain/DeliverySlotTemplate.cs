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
    public short DayOffset { get; set; }
    public int MaxBookings { get; set; } = 5;
    public bool IsActive { get; set; } = true;
}
