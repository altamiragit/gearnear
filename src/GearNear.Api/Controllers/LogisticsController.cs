using GearNear.Logistics.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/logistics")]
public class LogisticsController(ILogisticsService logisticsService) : ControllerBase
{
    public record CreateDeliveryRequest(Guid BookingId, string DeliveryType, DateTime ScheduledAt, string AddressSnapshot);

    [HttpPost("deliveries")]
    [Authorize]
    public async Task<IActionResult> CreateDelivery([FromBody] CreateDeliveryRequest request, CancellationToken ct)
    {
        var result = await logisticsService.CreateDeliveryAsync(request.BookingId, request.DeliveryType, request.ScheduledAt, request.AddressSnapshot, ct);
        return Ok(result);
    }

    [HttpPut("deliveries/status")]
    [Authorize]
    public async Task<IActionResult> UpdateDeliveryStatus([FromBody] UpdateDeliveryStatusRequest request, CancellationToken ct)
    {
        var result = await logisticsService.UpdateDeliveryStatusAsync(request, ct);
        return Ok(result);
    }

    [HttpGet("deliveries/booking/{bookingId:guid}")]
    [Authorize]
    public async Task<IActionResult> GetBookingDeliveries(Guid bookingId, CancellationToken ct)
    {
        var result = await logisticsService.GetBookingDeliveriesAsync(bookingId, ct);
        return Ok(result);
    }

    [HttpPost("driver/location")]
    [Authorize]
    public async Task<IActionResult> RecordDriverLocation([FromBody] RecordLocationRequest request, CancellationToken ct)
    {
        await logisticsService.RecordDriverLocationAsync(request, ct);
        return NoContent();
    }

    [HttpGet("driver/{driverId:guid}/location")]
    [Authorize]
    public async Task<IActionResult> GetLatestDriverLocation(Guid driverId, CancellationToken ct)
    {
        var result = await logisticsService.GetLatestDriverLocationAsync(driverId, ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("slots/{supplierId:guid}")]
    [Authorize]
    public async Task<IActionResult> GetSupplierSlots(Guid supplierId, CancellationToken ct)
    {
        var result = await logisticsService.GetSupplierSlotsAsync(supplierId, ct: ct);
        return Ok(result);
    }
}
