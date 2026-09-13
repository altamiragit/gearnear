namespace GearNear.Admin.Domain;

public class Dispute
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid OpenedBy { get; set; }
    public string Reason { get; set; } = "";

    /// <summary>open, under_review, resolved_renter, resolved_supplier, resolved_split or escalated.</summary>
    public string Status { get; set; } = "open";

    /// <summary>Set when the dispute arises from a damage claim rather than being raised directly.</summary>
    public Guid? DamageClaimId { get; set; }

    public string? ResolutionNote { get; set; }
    public Guid? ResolvedBy { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
