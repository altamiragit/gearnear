namespace GearNear.Admin.Domain;

public class Dispute
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid OpenedBy { get; set; }
    public string Reason { get; set; } = "";
    public string Status { get; set; } = "open";
    public string? ResolutionNote { get; set; }
    public Guid? ResolvedBy { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
