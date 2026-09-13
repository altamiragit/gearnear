using GearNear.Admin.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

/// <summary>
/// Raising a dispute is something a renter or supplier does, so it cannot live on
/// AdminController, which is admin-only. Reading and resolving disputes stays there.
/// </summary>
[ApiController]
[Route("api/v1/disputes")]
[Authorize]
public class DisputesController(IAdminService admin) : ControllerBase
{
    public record OpenDisputeRequest(Guid BookingId, string Reason, Guid? DamageClaimId);

    private Guid CurrentUserId => Guid.Parse(
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException());

    [HttpPost]
    public async Task<ActionResult<ApiResponse<Guid>>> Open(
        [FromBody] OpenDisputeRequest request, CancellationToken ct)
    {
        try
        {
            var id = await admin.CreateDisputeAsync(
                request.BookingId, CurrentUserId, request.Reason, request.DamageClaimId, ct);
            return Ok(ApiResponse<Guid>.Ok(id));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<Guid>.Fail(ex.Message));
        }
    }
}
