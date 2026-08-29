namespace GearNear.Payments.Domain;

public class Payout
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid SupplierId { get; set; }
    public decimal GrossAmount { get; set; }
    public decimal PlatformFee { get; set; }
    public decimal StripeFee { get; set; }
    public decimal NetAmount { get; set; }
    public string? StripeTransferId { get; set; }
    public string Status { get; set; } = "pending";
    public DateTime? ScheduledFor { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; }
}
