namespace GearNear.Payments.Domain;

public class DamageClaim
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }

    /// <summary>Who raised the claim — the supplier in the normal flow, an admin otherwise.</summary>
    public Guid OpenedBy { get; set; }

    public string Description { get; set; } = default!;
    public decimal ClaimedAmount { get; set; }

    /// <summary>Amount an admin actually awarded; null until the claim is ruled on.</summary>
    public decimal? AdminRulingAmount { get; set; }

    public string? AdminRulingNote { get; set; }
    public Guid? RuledBy { get; set; }
    public DateTime? ResolvedAt { get; set; }

    /// <summary>open, renter_responded, admin_ruling or resolved — enforced by chk_damage_claims_status.</summary>
    public string Status { get; set; } = "open";

    public string? RenterResponse { get; set; }
    public DateTime? ClaimDeadline { get; set; }
    public Guid? DisputeId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<DamageClaimEvidence> Evidence { get; set; } = new List<DamageClaimEvidence>();
}
