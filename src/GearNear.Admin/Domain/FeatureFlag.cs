namespace GearNear.Admin.Domain;

public class FeatureFlag
{
    public string Key { get; set; } = "";
    public bool IsEnabled { get; set; }
    public string? Description { get; set; }
    public Guid? UpdatedBy { get; set; }
    public DateTime UpdatedAt { get; set; }
}
