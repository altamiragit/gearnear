namespace GearNear.Payments.Domain;

public class PlatformFeeConfig
{
    public Guid Id { get; set; }
    public decimal FeePercentage { get; set; }
    public DateTime EffectiveFrom { get; set; }
    public Guid? CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}
