namespace GearNear.Payments.Domain;

public class Payment
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public string? StripePaymentIntentId { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "usd";
    public string Status { get; set; } = "pending";
    public decimal PlatformFee { get; set; }
    public decimal? StripeFee { get; set; }
    public decimal? NetAmount { get; set; }
    public Dictionary<string, object> Metadata { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
