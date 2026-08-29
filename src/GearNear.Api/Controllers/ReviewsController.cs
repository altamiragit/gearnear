using GearNear.Reviews.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/reviews")]
public class ReviewsController(IReviewsService reviewsService) : ControllerBase
{
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest request, CancellationToken ct)
    {
        var result = await reviewsService.CreateReviewAsync(request, ct);
        return CreatedAtAction(nameof(GetReview), new { id = result.Id }, result);
    }

    [HttpPost("{id:guid}/supplier-response")]
    [Authorize]
    public async Task<IActionResult> AddSupplierResponse(Guid id, [FromBody] AddSupplierResponseRequest request, CancellationToken ct)
    {
        var result = await reviewsService.AddSupplierResponseAsync(request with { ReviewId = id }, ct);
        return Ok(result);
    }

    [HttpGet("entity/{revieweeId:guid}")]
    public async Task<IActionResult> GetReviewsForEntity(Guid revieweeId, [FromQuery] string revieweeType, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    {
        var result = await reviewsService.GetReviewsForEntityAsync(revieweeId, revieweeType, page, pageSize, ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetReview(Guid id, CancellationToken ct)
    {
        var result = await reviewsService.GetReviewAsync(id, ct);
        return result is null ? NotFound() : Ok(result);
    }
}
