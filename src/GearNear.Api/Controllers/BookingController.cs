using GearNear.Booking.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/bookings")]
[Authorize]
public class BookingController(IBookingService bookingService) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ApiResponse<BookingDraft>>> CreateDraft(
        [FromBody] CreateBookingRequest request,
        CancellationToken ct)
    {
        try
        {
            var draft = await bookingService.CreateDraftAsync(request, ct);
            return Ok(ApiResponse<BookingDraft>.Ok(draft));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<BookingDraft>.Fail(ex.Message));
        }
    }

    [HttpPost("{id:guid}/confirm")]
    public async Task<ActionResult<ApiResponse<BookingDetail>>> Confirm(Guid id, CancellationToken ct)
    {
        try
        {
            var detail = await bookingService.ConfirmBookingAsync(id, ct);
            return Ok(ApiResponse<BookingDetail>.Ok(detail));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<BookingDetail>.Fail(ex.Message));
        }
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<ApiResponse<bool>>> Cancel(
        Guid id,
        [FromBody] CancelBookingRequest request,
        CancellationToken ct)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!Guid.TryParse(userIdClaim, out var cancelledBy))
            return Unauthorized(ApiResponse<bool>.Fail("Unable to resolve user identity."));

        try
        {
            await bookingService.CancelBookingAsync(id, cancelledBy, request.Reason, ct);
            return Ok(ApiResponse<bool>.Ok(true));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(ApiResponse<bool>.Fail(ex.Message));
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<BookingDetail>>> GetBooking(Guid id, CancellationToken ct)
    {
        var booking = await bookingService.GetBookingAsync(id, ct);
        if (booking is null)
            return NotFound(ApiResponse<BookingDetail>.Fail("Booking not found."));
        return Ok(ApiResponse<BookingDetail>.Ok(booking));
    }

    [HttpGet("renter/{renterId:guid}")]
    public async Task<ActionResult<ApiResponse<PagedResult<BookingSummary>>>> GetRenterBookings(
        Guid renterId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var result = await bookingService.GetRenterBookingsAsync(renterId, page, pageSize, ct);
        return Ok(ApiResponse<PagedResult<BookingSummary>>.Ok(result));
    }
}
