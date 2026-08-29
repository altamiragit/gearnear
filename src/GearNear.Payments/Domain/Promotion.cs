namespace GearNear.Payments.Domain;

public class Promotion
{
    public Guid Id { get; set; }
    public string Code { get; set; } = default!;
    public string DiscountType { get; set; } = default!;
    public decimal DiscountValue { get; set; }
    public decimal? MinOrderAmount { get; set; }
    public int? MaxUses { get; set; }
    public int UsedCount { get; set; }
    public DateTime ValidFrom { get; set; }
    public DateTime? ValidUntil { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}
