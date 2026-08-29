namespace GearNear.Payments.Domain;

public class DamageClaimEvidence
{
    public Guid Id { get; set; }
    public Guid DamageClaimId { get; set; }
    public Guid? SubmittedBy { get; set; }
    public string PhotoUrl { get; set; } = default!;
    public string? Caption { get; set; }
    public DateTime SubmittedAt { get; set; }

    public DamageClaim Claim { get; set; } = default!;
}
