namespace GearNear.Booking.Domain;

public class BookingItem
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid ItemId { get; set; }
    public string ItemTitleSnapshot { get; set; } = default!;
    public decimal UnitDailyRate { get; set; }
    public int RentalDays { get; set; }
    public short Quantity { get; set; } = 1;
    public decimal Subtotal { get; set; }
    public DateTime CreatedAt { get; set; }

    public Booking Booking { get; set; } = default!;
}
