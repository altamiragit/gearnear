namespace GearNear.Booking.Domain;

public class BookingHold
{
    public Guid ItemId { get; set; }
    public DateOnly BookingDate { get; set; }
    public Guid BookingId { get; set; }
    public DateTime ExpiresAt { get; set; }
}
