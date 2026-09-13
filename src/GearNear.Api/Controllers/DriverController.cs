using GearNear.Logistics.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/driver")]
// The driver-profile lookup already refuses non-drivers; the role gate stops the
// request before it reaches the database.
[Authorize(Roles = "driver,admin")]
public class DriverController(ILogisticsService logistics) : ControllerBase
{
    public record AdvanceRequest(string? Notes, string? ProofPhotoUrl, string? FailureReason);
    public record LocationRequest(decimal Lat, decimal Lng);

    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException());

    private async Task<Guid?> CurrentDriverIdAsync(CancellationToken ct) =>
        await logistics.ResolveDriverProfileIdAsync(CurrentUserId, ct);

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<DriverStatsDto>>> GetStats(CancellationToken ct)
    {
        var driverId = await CurrentDriverIdAsync(ct);
        if (driverId is null) return Forbid();
        var stats = await logistics.GetDriverStatsAsync(driverId.Value, ct);
        return Ok(ApiResponse<DriverStatsDto>.Ok(stats));
    }

    [HttpGet("deliveries")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<DriverDeliveryDto>>>> GetDeliveries(
        [FromQuery] string? status = null, CancellationToken ct = default)
    {
        var driverId = await CurrentDriverIdAsync(ct);
        if (driverId is null) return Forbid();
        var deliveries = await logistics.GetDriverDeliveriesAsync(driverId.Value, status, ct);
        return Ok(ApiResponse<IReadOnlyList<DriverDeliveryDto>>.Ok(deliveries));
    }

    [HttpGet("deliveries/{id:guid}")]
    public async Task<ActionResult<ApiResponse<DriverDeliveryDto>>> GetDelivery(Guid id, CancellationToken ct)
    {
        var driverId = await CurrentDriverIdAsync(ct);
        if (driverId is null) return Forbid();
        var delivery = await logistics.GetDriverDeliveryByIdAsync(driverId.Value, id, ct);
        return delivery is null
            ? NotFound(ApiResponse<DriverDeliveryDto>.Fail("Delivery not found."))
            : Ok(ApiResponse<DriverDeliveryDto>.Ok(delivery));
    }

    // op ∈ claim | start | complete | fail  ("action" is a reserved MVC route token)
    [HttpPost("deliveries/{id:guid}/{op}")]
    public async Task<ActionResult<ApiResponse<DeliveryDto>>> Advance(
        Guid id, string op, [FromBody] AdvanceRequest? body, CancellationToken ct)
    {
        var driverId = await CurrentDriverIdAsync(ct);
        if (driverId is null) return Forbid();
        try
        {
            var result = await logistics.AdvanceDeliveryAsync(
                driverId.Value, id, op,
                body?.Notes, body?.ProofPhotoUrl, body?.FailureReason, ct);
            return Ok(ApiResponse<DeliveryDto>.Ok(result));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ApiResponse<DeliveryDto>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<DeliveryDto>.Fail(ex.Message));
        }
    }

    [HttpPost("location")]
    public async Task<ActionResult<ApiResponse<object>>> RecordLocation(
        [FromBody] LocationRequest body, CancellationToken ct)
    {
        var driverId = await CurrentDriverIdAsync(ct);
        if (driverId is null) return Forbid();
        await logistics.RecordDriverLocationAsync(
            new RecordLocationRequest(driverId.Value, body.Lat, body.Lng), ct);
        return Ok(ApiResponse<object>.Ok(new { recorded = true }));
    }
}
