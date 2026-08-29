namespace GearNear.Catalog.Domain;

/// <summary>
/// One blocked day for one item. Blocks are per-date, not date ranges, and several
/// rows can share an (item, date): the partial unique indexes permit one manual block
/// (booking_id IS NULL) alongside one row per booking. Availability therefore has to
/// sum <see cref="QuantityBlocked"/> per date and compare it to the item's quantity.
/// </summary>
public class ItemAvailabilityBlock
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }

    /// <summary>Null for a manual block; otherwise the booking that reserved the units.</summary>
    public Guid? BookingId { get; set; }

    public DateOnly BlockedDate { get; set; }
    public int QuantityBlocked { get; set; }
    public string Reason { get; set; } = default!;
    public Guid? CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public Item Item { get; set; } = null!;
}
