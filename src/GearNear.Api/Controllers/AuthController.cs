using GearNear.Identity.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly IIdentityService _identityService;

    public AuthController(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<ApiResponse<AuthResult>>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken ct)
    {
        try
        {
            var result = await _identityService.RegisterAsync(request, ct);
            return Ok(ApiResponse<AuthResult>.Ok(result));
        }
        catch (UnauthorizedAccessException ex)
        {
            // Asking for a role that cannot be self-registered (admin, driver).
            return StatusCode(StatusCodes.Status403Forbidden, ApiResponse<AuthResult>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<AuthResult>.Fail(ex.Message));
        }
    }

    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<AuthResult>>> Login(
        [FromBody] LoginRequest request,
        CancellationToken ct)
    {
        try
        {
            var result = await _identityService.LoginAsync(request, ct);
            return Ok(ApiResponse<AuthResult>.Ok(result));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ApiResponse<AuthResult>.Fail(ex.Message));
        }
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<ApiResponse<AuthResult>>> Refresh(
        [FromBody] RefreshRequest request,
        CancellationToken ct)
    {
        try
        {
            var result = await _identityService.RefreshTokenAsync(request.RefreshToken, ct);
            return Ok(ApiResponse<AuthResult>.Ok(result));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ApiResponse<AuthResult>.Fail(ex.Message));
        }
    }

    [HttpPost("oauth")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<AuthResult>>> OAuthLogin(
        [FromBody] OAuthLoginRequest request,
        CancellationToken ct)
    {
        if (request.Provider is not ("google" or "apple"))
            return BadRequest(ApiResponse<AuthResult>.Fail("Provider must be \"google\" or \"apple\"."));

        try
        {
            var result = await _identityService.OAuthLoginAsync(request, ct);
            return Ok(ApiResponse<AuthResult>.Ok(result));
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ApiResponse<AuthResult>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<AuthResult>.Fail(ex.Message));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<AuthResult>.Fail(ex.Message));
        }
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<UserProfile>>> Me(CancellationToken ct)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (userIdClaim is null || !Guid.TryParse(userIdClaim, out var userId))
            return Unauthorized(ApiResponse<UserProfile>.Fail("Invalid token."));

        var profile = await _identityService.GetUserProfileAsync(userId, ct);
        if (profile is null)
            return NotFound(ApiResponse<UserProfile>.Fail("User not found."));

        return Ok(ApiResponse<UserProfile>.Ok(profile));
    }
}

public record RefreshRequest(string RefreshToken);
