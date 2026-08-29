namespace GearNear.Payments.Domain;

/// <summary>
/// A single money movement against a booking. Fee breakdown deliberately lives on
/// <see cref="Payout"/>, not here — the schema models gross/platform_fee/net there.
/// </summary>
public class Payment
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }

    /// <summary>Set when the payment is attributable to one booking line rather than the whole booking.</summary>
    public Guid? BookingItemId { get; set; }

    /// <summary>Must be one of <see cref="PaymentType"/> — enforced by chk_payments_type.</summary>
    public string Type { get; set; } = default!;

    public string? StripeIntentId { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";

    /// <summary>pending, succeeded, failed, refunded or cancelled — enforced by chk_payments_status.</summary>
    public string Status { get; set; } = "pending";

    public string? FailureReason { get; set; }
    public DateTime? CapturedAt { get; set; }
    public DateTime? RefundedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>The values permitted by the chk_payments_type CHECK constraint.</summary>
public static class PaymentType
{
    public const string RentalCharge   = "rental_charge";
    public const string DeliveryCharge = "delivery_charge";
    public const string DepositHold    = "deposit_hold";
    public const string DepositCapture = "deposit_capture";
    public const string DepositRelease = "deposit_release";
    public const string DamageCharge   = "damage_charge";
    public const string Refund         = "refund";
    public const string PlatformFee    = "platform_fee";
}
