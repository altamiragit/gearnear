namespace GearNear.Identity.Contracts;

public record AuthResult(string AccessToken, string RefreshToken, DateTime ExpiresAt);

public record RegisterRequest(string Email, string Password, string FullName, string? Phone, string? Locale, string? Timezone);

public record LoginRequest(string Email, string Password);

public record UserProfile(Guid Id, string Email, string FullName, string? Phone, IReadOnlyList<string> Roles, DateTime CreatedAt);

/// <summary>
/// Request to authenticate (or register) a user via a provider-issued OAuth ID token.
/// </summary>
/// <param name="Provider">The OAuth provider: "google" or "apple".</param>
/// <param name="IdToken">The raw ID token issued by the provider.</param>
/// <param name="RequestedRole">
/// The role to assign on first-time registration ("renter" | "supplier").
/// Ignored for returning users. Defaults to "renter" when null or unrecognised.
/// </param>
public record OAuthLoginRequest(string Provider, string IdToken, string? RequestedRole);

public interface IIdentityService
{
    Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct);
    Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct);
    Task<AuthResult> RefreshTokenAsync(string refreshToken, CancellationToken ct);
    Task<UserProfile?> GetUserProfileAsync(Guid userId, CancellationToken ct);
    Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct);

    /// <summary>
    /// Verify a provider-issued OAuth ID token, then find-or-create the GearNear user,
    /// and issue a GearNear JWT + refresh-token pair.
    /// </summary>
    Task<AuthResult> OAuthLoginAsync(OAuthLoginRequest request, CancellationToken ct = default);
}
