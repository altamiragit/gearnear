namespace GearNear.Catalog.Domain;

public class SupplierProfile
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string BusinessName { get; set; } = "";
    public string? Description { get; set; }
    public string VerificationLevel { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
