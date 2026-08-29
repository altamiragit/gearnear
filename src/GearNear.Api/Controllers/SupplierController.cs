using GearNear.Catalog.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/supplier")]
[Authorize]
public class SupplierController(ISupplierService supplier) : ControllerBase
{
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException());

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<SupplierStatsDto>>> GetStats(CancellationToken ct)
    {
        var stats = await supplier.GetStatsAsync(CurrentUserId, ct);
        return Ok(ApiResponse<SupplierStatsDto>.Ok(stats));
    }

    [HttpGet("listings")]
    public async Task<ActionResult<ApiResponse<PagedResult<ItemSummaryDto>>>> GetListings(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    {
        var result = await supplier.GetListingsAsync(CurrentUserId, page, pageSize, ct);
        return Ok(ApiResponse<PagedResult<ItemSummaryDto>>.Ok(result));
    }

    [HttpPost("listings")]
    public async Task<ActionResult<ApiResponse<object>>> CreateListing(
        [FromBody] CreateItemDto dto, CancellationToken ct)
    {
        var id = await supplier.CreateListingAsync(CurrentUserId, dto, ct);
        return Ok(ApiResponse<object>.Ok(new { id }));
    }

    [HttpPatch("listings/{itemId:guid}/active")]
    public async Task<ActionResult> ToggleActive(
        Guid itemId, [FromBody] ToggleActiveDto dto, CancellationToken ct)
    {
        await supplier.ToggleListingActiveAsync(CurrentUserId, itemId, dto.IsActive, ct);
        return NoContent();
    }

    [HttpGet("bookings")]
    public async Task<ActionResult<ApiResponse<PagedResult<SupplierBookingDto>>>> GetBookings(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        CancellationToken ct = default)
    {
        var result = await supplier.GetBookingsAsync(CurrentUserId, page, pageSize, status, ct);
        return Ok(ApiResponse<PagedResult<SupplierBookingDto>>.Ok(result));
    }

    [HttpPost("bookings/{bookingId:guid}/confirm")]
    public async Task<ActionResult> ConfirmBooking(Guid bookingId, CancellationToken ct)
    {
        await supplier.ConfirmBookingAsync(CurrentUserId, bookingId, ct);
        return NoContent();
    }

    [HttpPost("bookings/{bookingId:guid}/decline")]
    public async Task<ActionResult> DeclineBooking(Guid bookingId, CancellationToken ct)
    {
        await supplier.DeclineBookingAsync(CurrentUserId, bookingId, ct);
        return NoContent();
    }

    [HttpGet("listings/{itemId:guid}/photos")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<ItemPhotoDto>>>> GetPhotos(
        Guid itemId, CancellationToken ct)
    {
        var photos = await supplier.GetPhotosAsync(CurrentUserId, itemId, ct);
        return Ok(ApiResponse<IReadOnlyList<ItemPhotoDto>>.Ok(photos));
    }

    [HttpPost("listings/{itemId:guid}/photos")]
    [RequestSizeLimit(10 * 1024 * 1024)] // 10 MB
    public async Task<ActionResult<ApiResponse<ItemPhotoDto>>> UploadPhoto(
        Guid itemId, IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest(ApiResponse<ItemPhotoDto>.Fail("No file provided."));

        var allowed = new[] { "image/jpeg", "image/png", "image/webp" };
        if (!allowed.Contains(file.ContentType.ToLower()))
            return BadRequest(ApiResponse<ItemPhotoDto>.Fail("Only JPEG, PNG, and WebP images are accepted."));

        try
        {
            await using var stream = file.OpenReadStream();
            var photo = await supplier.AddPhotoAsync(CurrentUserId, itemId, stream, file.FileName, file.ContentType, ct);
            return Ok(ApiResponse<ItemPhotoDto>.Ok(photo));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(ApiResponse<ItemPhotoDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("listings/{itemId:guid}/photos/{photoId:guid}")]
    public async Task<ActionResult> DeletePhoto(Guid itemId, Guid photoId, CancellationToken ct)
    {
        try
        {
            await supplier.DeletePhotoAsync(CurrentUserId, itemId, photoId, ct);
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(ApiResponse<bool>.Fail(ex.Message));
        }
    }

    [HttpGet("slots")]
    public ActionResult<ApiResponse<object[]>> GetSlots(
        [FromQuery] string from, [FromQuery] string to)
    {
        // Stub — slot management UI is built; backend CRUD coming in next iteration
        return Ok(ApiResponse<object[]>.Ok([]));
    }

    [HttpGet("payouts")]
    public ActionResult<ApiResponse<PagedResult<object>>> GetPayouts(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        // Stub — Stripe Connect payout history coming in next iteration
        var result = new PagedResult<object>([], 0, page, pageSize);
        return Ok(ApiResponse<PagedResult<object>>.Ok(result));
    }
}
