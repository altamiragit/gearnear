using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using Hangfire.Dashboard;

namespace GearNear.Api.Infrastructure;

/// <summary>
/// Basic-auth gate for the Hangfire dashboard, using Hangfire:DashboardUser and
/// Hangfire:DashboardPassword. Hangfire's default filter only allows local requests,
/// which is not a meaningful boundary behind a reverse proxy — every request there
/// arrives from the proxy and looks local.
/// </summary>
public sealed class HangfireDashboardAuthorization(string user, string password) : IDashboardAuthorizationFilter
{
    public bool Authorize(DashboardContext context)
    {
        var http = context.GetHttpContext();

        if (AuthenticationHeaderValue.TryParse(http.Request.Headers.Authorization, out var header)
            && string.Equals(header.Scheme, "Basic", StringComparison.OrdinalIgnoreCase)
            && header.Parameter is not null
            && IsValid(header.Parameter))
        {
            return true;
        }

        http.Response.StatusCode = StatusCodes.Status401Unauthorized;
        http.Response.Headers.WWWAuthenticate = "Basic realm=\"Hangfire\"";
        return false;
    }

    private bool IsValid(string encoded)
    {
        string decoded;
        try
        {
            decoded = Encoding.UTF8.GetString(Convert.FromBase64String(encoded));
        }
        catch (FormatException)
        {
            return false;
        }

        var separator = decoded.IndexOf(':');
        if (separator < 0) return false;

        // Fixed-time comparison so the dashboard cannot be probed character by character.
        return FixedTimeEquals(decoded[..separator], user)
             & FixedTimeEquals(decoded[(separator + 1)..], password);
    }

    private static bool FixedTimeEquals(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(a), Encoding.UTF8.GetBytes(b));
}
