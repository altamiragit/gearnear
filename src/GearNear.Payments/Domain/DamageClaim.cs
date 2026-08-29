namespace GearNear.Payments.Domain;

public class DamageClaim
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid SupplierId { get; set; }
    public string Description { get; set; } = default!;
    public decimal ClaimedAmount { get; set; }
    public decimal? ApprovedAmount { get; set; }
    public string Status { get; set; } = "pending";
    public Guid? DisputeId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<DamageClaimEvidence> Evidence { get; set; } = new List<DamageClaimEvidence>();
}
