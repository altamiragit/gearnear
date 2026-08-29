namespace GearNear.Catalog.Domain;

public class ItemAvailabilityBlock
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public Guid? BookingId { get; set; }
    public DateOnly BlockStart { get; set; }
    public DateOnly BlockEnd { get; set; }
    public string? Reason { get; set; }
    public DateTime CreatedAt { get; set; }
    public Item Item { get; set; } = null!;
}
