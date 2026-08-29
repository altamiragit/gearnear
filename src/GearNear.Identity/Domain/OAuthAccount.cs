namespace GearNear.Identity.Domain;

public class OAuthAccount
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string Provider { get; set; } = default!;        // "google" | "apple"
    public string ProviderUserId { get; set; } = default!;
    public string? ProviderEmail { get; set; }
    public DateTime CreatedAt { get; set; }
    public User User { get; set; } = default!;
}
