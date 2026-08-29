namespace GearNear.Payments.Domain;

/// <summary>
/// Supplier earnings for a booking. chk_payouts_net_equals_gross_minus_fee requires
/// NetAmount == GrossAmount - PlatformFee exactly, so set all three together.
/// </summary>
public class Payout
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid SupplierId { get; set; }
    public decimal GrossAmount { get; set; }
    public decimal PlatformFee { get; set; }
    public decimal NetAmount { get; set; }
    public string? StripeTransferId { get; set; }

    /// <summary>pending, processing, paid, failed or on_hold — enforced by chk_payouts_status.</summary>
    public string Status { get; set; } = "pending";

    /// <summary>Earliest release date; the deposit-hold window after rental end.</summary>
    public DateTime? ScheduledFor { get; set; }

    /// <summary>Why the payout is held — paired with Status 'on_hold'.</summary>
    public string? HoldReason { get; set; }

    /// <summary>Set once any damage claim against the booking is settled.</summary>
    public DateTime? DamageClaimClearedAt { get; set; }

    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; }
}
