namespace GearNear.Payments.Domain;

public class DamageClaimEvidence
{
    public Guid Id { get; set; }
    public Guid DamageClaimId { get; set; }
    public string Url { get; set; } = default!;
    public DateTime UploadedAt { get; set; }

    public DamageClaim Claim { get; set; } = default!;
}
