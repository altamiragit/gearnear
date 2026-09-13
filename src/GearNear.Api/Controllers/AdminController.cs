using GearNear.Admin.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/admin")]
// Role-gated, not merely authenticated: middleware.ts protects the /admin pages but
// the API is the real boundary, and [Authorize] alone let any signed-in renter read
// every user's email and disable accounts.
[Authorize(Roles = "admin")]
public class AdminController(IAdminService admin) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException());

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<PlatformStatsDto>>> GetStats(CancellationToken ct)
        => Ok(ApiResponse<PlatformStatsDto>.Ok(await admin.GetStatsAsync(ct)));

    [HttpGet("users")]
    public async Task<ActionResult<ApiResponse<PagedResult<AdminUserDto>>>> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? role = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
        => Ok(ApiResponse<PagedResult<AdminUserDto>>.Ok(
            await admin.GetUsersAsync(page, pageSize, role, search, ct)));

    [HttpPatch("users/{userId:guid}/active")]
    public async Task<ActionResult> SetUserActive(
        Guid userId, [FromBody] SetActiveDto dto, CancellationToken ct)
    {
        await admin.SetUserActiveAsync(userId, dto.IsActive, ct);
        return NoContent();
    }

    [HttpGet("disputes")]
    public async Task<ActionResult<ApiResponse<PagedResult<AdminDisputeDto>>>> GetDisputes(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        CancellationToken ct = default)
        => Ok(ApiResponse<PagedResult<AdminDisputeDto>>.Ok(
            await admin.GetDisputesAsync(page, pageSize, status, ct)));

    [HttpPost("disputes/{disputeId:guid}/resolve")]
    public async Task<ActionResult> ResolveDispute(
        Guid disputeId, [FromBody] ResolveDisputeDto dto, CancellationToken ct)
    {
        await admin.ResolveDisputeAsync(disputeId, CurrentUserId, dto, ct);
        return NoContent();
    }

    [HttpGet("flags")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<FeatureFlagDto>>>> GetFlags(CancellationToken ct)
        => Ok(ApiResponse<IReadOnlyList<FeatureFlagDto>>.Ok(await admin.GetFeatureFlagsAsync(ct)));

    [HttpPut("flags/{key}")]
    public async Task<ActionResult> UpsertFlag(
        string key, [FromBody] UpsertFlagDto dto, CancellationToken ct)
    {
        await admin.UpsertFeatureFlagAsync(key, CurrentUserId, dto.IsEnabled, dto.Description, ct);
        return NoContent();
    }

    [HttpPatch("flags/{key}/toggle")]
    public async Task<ActionResult> ToggleFlag(
        string key, [FromBody] ToggleFlagDto dto, CancellationToken ct)
    {
        await admin.ToggleFeatureFlagAsync(key, CurrentUserId, dto.IsEnabled, ct);
        return NoContent();
    }

    [HttpGet("audit")]
    public async Task<ActionResult<ApiResponse<PagedResult<AuditLogDto>>>> GetAuditLog(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50, CancellationToken ct = default)
        => Ok(ApiResponse<PagedResult<AuditLogDto>>.Ok(
            await admin.GetAuditLogAsync(page, pageSize, ct)));
}

public record SetActiveDto(bool IsActive);
public record UpsertFlagDto(bool IsEnabled, string? Description);
