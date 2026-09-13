using GearNear.Catalog.Contracts;
using GearNear.Logistics.Contracts;
using GearNear.Payments.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/supplier")]
// Without the role gate a renter reached the service and got a 500 from the missing
// supplier profile, rather than a clean refusal.
[Authorize(Roles = "supplier,admin")]
public class SupplierController(
    ISupplierService supplier,
    ILogisticsService logistics,
    IPaymentsService payments) : ControllerBase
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

    // Slot templates are recurring windows relative to a booking (DayOffset from
    // OffsetReference), not calendar dates, so these take no date range.
    [HttpGet("slots")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SlotTemplateDto>>>> GetSlots(
        [FromQuery] bool activeOnly = true, CancellationToken ct = default)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        var slots = await logistics.GetSupplierSlotsAsync(supplierId, activeOnly, ct);
        return Ok(ApiResponse<IReadOnlyList<SlotTemplateDto>>.Ok(slots));
    }

    [HttpPost("slots")]
    public async Task<ActionResult<ApiResponse<SlotTemplateDto>>> CreateSlot(
        [FromBody] SaveSlotTemplateRequest request, CancellationToken ct)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        try
        {
            var slot = await logistics.CreateSlotTemplateAsync(supplierId, request, ct);
            return CreatedAtAction(nameof(GetSlots), ApiResponse<SlotTemplateDto>.Ok(slot));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<SlotTemplateDto>.Fail(ex.Message));
        }
    }

    [HttpPut("slots/{templateId:guid}")]
    public async Task<ActionResult<ApiResponse<SlotTemplateDto>>> UpdateSlot(
        Guid templateId, [FromBody] SaveSlotTemplateRequest request, CancellationToken ct)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        try
        {
            var slot = await logistics.UpdateSlotTemplateAsync(supplierId, templateId, request, ct);
            return Ok(ApiResponse<SlotTemplateDto>.Ok(slot));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<SlotTemplateDto>.Fail(ex.Message));
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(ApiResponse<SlotTemplateDto>.Fail(ex.Message));
        }
    }

    [HttpDelete("slots/{templateId:guid}")]
    public async Task<ActionResult> DeleteSlot(Guid templateId, CancellationToken ct)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        try
        {
            await logistics.DeleteSlotTemplateAsync(supplierId, templateId, ct);
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(ApiResponse<bool>.Fail(ex.Message));
        }
    }

    [HttpGet("payouts")]
    public async Task<ActionResult<ApiResponse<PagedResult<PayoutDto>>>> GetPayouts(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        var result = await payments.GetSupplierPayoutsAsync(supplierId, page, pageSize, ct);
        return Ok(ApiResponse<PagedResult<PayoutDto>>.Ok(result));
    }

    [HttpGet("earnings")]
    public async Task<ActionResult<ApiResponse<SupplierEarningsDto>>> GetEarnings(CancellationToken ct)
    {
        var supplierId = await supplier.GetProfileIdAsync(CurrentUserId, ct);
        var earnings = await payments.GetSupplierEarningsAsync(supplierId, ct);
        return Ok(ApiResponse<SupplierEarningsDto>.Ok(earnings));
    }
}
