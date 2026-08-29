namespace GearNear.Booking.Domain;

public class Booking
{
    public Guid Id { get; set; }
    public string BookingRef { get; set; } = default!;
    public Guid RenterId { get; set; }
    public Guid SupplierId { get; set; }
    public Guid CityId { get; set; }
    public string Status { get; set; } = "draft";
    public DateOnly RentalStart { get; set; }
    public DateOnly RentalEnd { get; set; }
    public decimal Subtotal { get; set; }
    public decimal DepositTotal { get; set; }
    public decimal PlatformFee { get; set; }
    public decimal TotalAmount { get; set; }
    public string? DeliveryHotelName { get; set; }
    public string? DeliveryAddress { get; set; }
    public string? CancellationPolicySnapshot { get; set; }
    public DateTime? HoldExpiresAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<BookingItem> Items { get; set; } = new List<BookingItem>();
    public ICollection<BookingStatusHistory> StatusHistory { get; set; } = new List<BookingStatusHistory>();
}
