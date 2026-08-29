using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using GearNear.Identity.Contracts;
using GearNear.Identity.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

// Both IdentityModel namespaces above declare JwtRegisteredClaimNames; the constants are
// identical, so bind to the modern one. JwtSecurityToken still comes from the legacy one.
using JwtRegisteredClaimNames = Microsoft.IdentityModel.JsonWebTokens.JwtRegisteredClaimNames;

namespace GearNear.Identity.Infrastructure;

// ── OAuth token-info response shapes ─────────────────────────────────────────

/// <summary>Google tokeninfo endpoint response (subset of fields we need).</summary>
internal sealed record GoogleTokenInfo(
    [property: JsonPropertyName("sub")]            string Sub,
    [property: JsonPropertyName("email")]          string Email,
    [property: JsonPropertyName("email_verified")] string EmailVerified,
    [property: JsonPropertyName("name")]           string? Name,
    [property: JsonPropertyName("aud")]            string Aud
);

// ─────────────────────────────────────────────────────────────────────────────

public sealed class IdentityService : IIdentityService
{
    private readonly IdentityDbContext _db;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;

    public IdentityService(IdentityDbContext db, IConfiguration config, IHttpClientFactory httpClientFactory)
    {
        _db = db;
        _config = config;
        _httpClientFactory = httpClientFactory;
    }

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var existingUser = await _db.Users
            .FirstOrDefaultAsync(u => u.Email == request.Email.ToLowerInvariant() && u.DeletedAt == null, ct);

        if (existingUser is not null)
            throw new InvalidOperationException("A user with this email address already exists.");

        var roleName = ResolveSelfRegisterableRole(request.Role);

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == roleName, ct)
            ?? throw new InvalidOperationException($"Role '{roleName}' not found. Ensure seed data has been applied.");

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = request.Email.ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            FullName = request.FullName,
            Phone = request.Phone,
            Locale = request.Locale ?? "en",
            Timezone = request.Timezone ?? "UTC",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };

        user.RoleAssignments.Add(new UserRoleAssignment
        {
            UserId = user.Id,
            RoleId = role.Id,
            AssignedAt = DateTime.UtcNow
        });

        _db.Users.Add(user);

        // Supplier-keyed tables reference supplier_profiles.id, so without this row
        // every supplier endpoint fails to resolve a profile for the new account.
        if (roleName == "supplier")
        {
            _db.SupplierProfiles.Add(new SupplierProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                BusinessName = string.IsNullOrWhiteSpace(request.BusinessName)
                    ? request.FullName
                    : request.BusinessName.Trim(),
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }

        await _db.SaveChangesAsync(ct);

        return await IssueTokenPairAsync(user, [role.Name], ct);
    }

    /// <summary>
    /// Whitelists the roles a stranger may grant themselves. Anything unrecognised
    /// falls back to renter; admin and driver are refused outright rather than
    /// silently downgraded, so a caller cannot believe it got a role it did not.
    /// </summary>
    private static string ResolveSelfRegisterableRole(string? requested)
    {
        if (string.IsNullOrWhiteSpace(requested))
            return "renter";

        return requested.Trim().ToLowerInvariant() switch
        {
            "renter"   => "renter",
            "supplier" => "supplier",
            "admin"    => throw new UnauthorizedAccessException("The admin role cannot be self-registered."),
            "driver"   => throw new UnauthorizedAccessException("Driver accounts are created by a supplier, not self-registered."),
            _          => "renter"
        };
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var user = await _db.Users
            .Include(u => u.RoleAssignments)
                .ThenInclude(ra => ra.Role)
            .FirstOrDefaultAsync(u => u.Email == request.Email.ToLowerInvariant() && u.DeletedAt == null, ct);

        if (user is null || string.IsNullOrEmpty(user.PasswordHash) || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");

        if (user.SuspendedAt.HasValue)
            throw new UnauthorizedAccessException("This account has been suspended.");

        var roles = user.RoleAssignments.Select(ra => ra.Role.Name).ToArray();
        return await IssueTokenPairAsync(user, roles, ct);
    }

    public async Task<AuthResult> RefreshTokenAsync(string refreshToken, CancellationToken ct)
    {
        var tokenHash = ComputeSha256Hash(refreshToken);

        var storedToken = await _db.RefreshTokens
            .Include(rt => rt.User)
                .ThenInclude(u => u.RoleAssignments)
                    .ThenInclude(ra => ra.Role)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, ct);

        if (storedToken is null || !storedToken.IsActive)
            throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        storedToken.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        var roles = storedToken.User.RoleAssignments.Select(ra => ra.Role.Name).ToArray();
        return await IssueTokenPairAsync(storedToken.User, roles, ct);
    }

    public async Task<UserProfile?> GetUserProfileAsync(Guid userId, CancellationToken ct)
    {
        var user = await _db.Users
            .Include(u => u.RoleAssignments)
                .ThenInclude(ra => ra.Role)
            .FirstOrDefaultAsync(u => u.Id == userId && u.DeletedAt == null, ct);

        if (user is null) return null;

        return new UserProfile(
            user.Id,
            user.Email,
            user.FullName,
            user.Phone,
            user.RoleAssignments.Select(ra => ra.Role.Name).ToList().AsReadOnly(),
            user.CreatedAt
        );
    }

    public async Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct)
    {
        var tokenHash = ComputeSha256Hash(refreshToken);
        var storedToken = await _db.RefreshTokens.FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, ct);

        if (storedToken is not null && storedToken.RevokedAt is null)
        {
            storedToken.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task<AuthResult> OAuthLoginAsync(OAuthLoginRequest request, CancellationToken ct)
    {
        // 1. Verify the ID token with the provider and extract canonical claims.
        var (providerUserId, providerEmail, displayName) = request.Provider switch
        {
            "google" => await VerifyGoogleTokenAsync(request.IdToken, ct),
            "apple"  => await VerifyAppleTokenAsync(request.IdToken, ct),
            _        => throw new ArgumentException($"Unsupported OAuth provider: {request.Provider}")
        };

        // 2. Look up or create the GearNear user.
        var oauthAccount = await _db.OAuthAccounts
            .Include(a => a.User)
                .ThenInclude(u => u.RoleAssignments)
                    .ThenInclude(ra => ra.Role)
            .FirstOrDefaultAsync(
                a => a.Provider == request.Provider && a.ProviderUserId == providerUserId, ct);

        User user;

        if (oauthAccount is not null)
        {
            // Returning OAuth user — use the linked GearNear account.
            user = oauthAccount.User;
        }
        else
        {
            // No existing OAuth link — check for a matching email account.
            var emailLower = providerEmail?.ToLowerInvariant();

            var existingUser = emailLower is not null
                ? await _db.Users
                    .Include(u => u.RoleAssignments)
                        .ThenInclude(ra => ra.Role)
                    .FirstOrDefaultAsync(
                        u => u.Email == emailLower && u.DeletedAt == null, ct)
                : null;

            if (existingUser is not null)
            {
                // Link the OAuth account to the existing email-based user.
                user = existingUser;
            }
            else
            {
                // Brand-new user — create account with no password.
                var roleName = request.RequestedRole?.ToLowerInvariant() is "supplier"
                    ? "supplier"
                    : "renter";

                var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == roleName, ct)
                    ?? throw new InvalidOperationException($"Role '{roleName}' not found. Ensure seed data has been applied.");

                user = new User
                {
                    Id              = Guid.NewGuid(),
                    Email           = emailLower ?? $"{request.Provider}.{providerUserId}@oauth.gearnear.internal",
                    PasswordHash    = string.Empty,   // no password for OAuth accounts
                    FullName        = displayName ?? emailLower ?? providerUserId,
                    Locale          = "en",
                    Timezone        = "UTC",
                    EmailVerifiedAt = DateTime.UtcNow, // provider already verified the email
                    CreatedAt       = DateTime.UtcNow,
                    UpdatedAt       = DateTime.UtcNow,
                };

                user.RoleAssignments.Add(new UserRoleAssignment
                {
                    UserId     = user.Id,
                    RoleId     = role.Id,
                    AssignedAt = DateTime.UtcNow
                });

                _db.Users.Add(user);
            }

            // Create the oauth_accounts link row for both new and email-matched users.
            _db.OAuthAccounts.Add(new OAuthAccount
            {
                Id             = Guid.NewGuid(),
                UserId         = user.Id,
                Provider       = request.Provider,
                ProviderUserId = providerUserId,
                ProviderEmail  = providerEmail,
                CreatedAt      = DateTime.UtcNow,
            });

            await _db.SaveChangesAsync(ct);

            // Re-load role assignments for the user (EF navigation may not be populated yet).
            if (user.RoleAssignments.Count == 0)
            {
                await _db.Entry(user)
                    .Collection(u => u.RoleAssignments)
                    .Query()
                    .Include(ra => ra.Role)
                    .LoadAsync(ct);
            }
        }

        // 3. Guard: suspended account.
        if (user.SuspendedAt.HasValue)
            throw new UnauthorizedAccessException("Account suspended.");

        // 4. Issue GearNear JWT + refresh token.
        var roles = user.RoleAssignments.Select(ra => ra.Role.Name).ToArray();
        return await IssueTokenPairAsync(user, roles, ct);
    }

    // ── OAuth token verification helpers ──────────────────────────────────────

    /// <summary>
    /// Calls Google's tokeninfo endpoint and returns (sub, email, name).
    /// Throws <see cref="UnauthorizedAccessException"/> on audience mismatch or HTTP error.
    /// </summary>
    private async Task<(string Sub, string? Email, string? Name)> VerifyGoogleTokenAsync(
        string idToken, CancellationToken ct)
    {
        var expectedClientId = _config["OAuth:Google:ClientId"]
            ?? throw new InvalidOperationException("OAuth:Google:ClientId is not configured.");

        using var http = _httpClientFactory.CreateClient("oauth");

        var url = $"https://oauth2.googleapis.com/tokeninfo?id_token={Uri.EscapeDataString(idToken)}";
        var response = await http.GetAsync(url, ct);

        if (!response.IsSuccessStatusCode)
            throw new UnauthorizedAccessException("Google ID token verification failed.");

        var json = await response.Content.ReadAsStringAsync(ct);
        var info = JsonSerializer.Deserialize<GoogleTokenInfo>(json)
            ?? throw new UnauthorizedAccessException("Google returned an unreadable token-info response.");

        // Verify the token was issued for this application.
        if (!string.Equals(info.Aud, expectedClientId, StringComparison.Ordinal))
            throw new UnauthorizedAccessException("Invalid token audience.");

        if (!string.Equals(info.EmailVerified, "true", StringComparison.OrdinalIgnoreCase))
            throw new UnauthorizedAccessException("Google account email is not verified.");

        return (info.Sub, info.Email, info.Name);
    }

    // Simple JWKS cache — Apple rotates keys infrequently; cache for 1 hour.
    private static (JsonWebKeySet Keys, DateTime FetchedAt)? _appleJwks;

    /// <summary>
    /// Validates an Apple ID token via JWKS signature verification.
    /// Fetches Apple's public keys from <c>https://appleid.apple.com/auth/keys</c>,
    /// caches them for 1 hour, and validates issuer, audience, lifetime, and signature.
    /// Returns (sub, email, null) on success.
    /// </summary>
    private async Task<(string Sub, string? Email, string? Name)> VerifyAppleTokenAsync(
        string idToken, CancellationToken ct)
    {
        var expectedServiceId = _config["OAuth:Apple:ServiceId"]
            ?? throw new InvalidOperationException("OAuth:Apple:ServiceId is not configured.");

        // Fetch (or use cached) Apple JWKS.
        if (_appleJwks is null || DateTime.UtcNow - _appleJwks.Value.FetchedAt > TimeSpan.FromHours(1))
        {
            using var http = _httpClientFactory.CreateClient("oauth");
            var jwksJson = await http.GetStringAsync("https://appleid.apple.com/auth/keys", ct);
            _appleJwks = (new JsonWebKeySet(jwksJson), DateTime.UtcNow);
        }

        var parameters = new TokenValidationParameters
        {
            ValidIssuer              = "https://appleid.apple.com",
            ValidAudience            = expectedServiceId,
            IssuerSigningKeys        = _appleJwks.Value.Keys.GetSigningKeys(),
            ValidateIssuer           = true,
            ValidateAudience         = true,
            ValidateLifetime         = true,
            ValidateIssuerSigningKey = true,
        };

        var handler = new JsonWebTokenHandler();
        var result = handler.ValidateToken(idToken, parameters);

        if (!result.IsValid)
            throw new UnauthorizedAccessException("Apple ID token signature validation failed.");

        var sub = result.ClaimsIdentity.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? throw new UnauthorizedAccessException("Apple ID token missing 'sub' claim.");

        var email = result.ClaimsIdentity.FindFirst(JwtRegisteredClaimNames.Email)?.Value;

        return (sub, email, null);
    }

    private async Task<AuthResult> IssueTokenPairAsync(User user, string[] roles, CancellationToken ct)
    {
        var secretKey = _config["Jwt:SecretKey"] ?? throw new InvalidOperationException("Jwt:SecretKey is not configured.");
        var issuer = _config["Jwt:Issuer"] ?? "gearnear-api";
        var audience = _config["Jwt:Audience"] ?? "gearnear-app";
        var expiryMinutes = int.TryParse(_config["Jwt:AccessTokenExpiryMinutes"], out var mins) ? mins : 15;
        var refreshExpiryDays = int.TryParse(_config["Jwt:RefreshTokenExpiryDays"], out var days) ? days : 30;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var claims = new List<System.Security.Claims.Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            // Short, unmapped claims the SPA reads directly from the decoded JWT
            // (the ClaimTypes.Role entries below serialize under a long URI key).
            new("name", user.FullName),
            new("role", SelectPrimaryRole(roles)),
        };
        claims.AddRange(roles.Select(r => new System.Security.Claims.Claim(ClaimTypes.Role, r)));

        var token = new JwtSecurityToken(issuer, audience, claims, expires: expiresAt, signingCredentials: creds);
        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);

        var rawRefreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var refreshTokenHash = ComputeSha256Hash(rawRefreshToken);

        _db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = refreshTokenHash,
            ExpiresAt = DateTime.UtcNow.AddDays(refreshExpiryDays),
            CreatedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return new AuthResult(accessToken, rawRefreshToken, expiresAt);
    }

    // The SPA session holds a single role; pick the highest-privilege one the
    // user holds so multi-role accounts land on their most capable portal.
    private static string SelectPrimaryRole(string[] roles)
    {
        foreach (var role in new[] { "admin", "supplier", "driver", "renter" })
            if (roles.Contains(role)) return role;
        return roles.FirstOrDefault() ?? "renter";
    }

    private static string ComputeSha256Hash(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
