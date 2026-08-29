using GearNear.Catalog.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Mvc;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1")]
public class CatalogController(ICatalogService catalog) : ControllerBase
{
    [HttpGet("cities")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<CityDto>>>> GetCities(CancellationToken ct)
    {
        var cities = await catalog.GetServiceableCitiesAsync(ct);
        return Ok(ApiResponse<IReadOnlyList<CityDto>>.Ok(cities));
    }

    [HttpGet("categories")]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<CategoryDto>>>> GetCategories(CancellationToken ct)
    {
        var cats = await catalog.GetCategoriesAsync(ct);
        return Ok(ApiResponse<IReadOnlyList<CategoryDto>>.Ok(cats));
    }

    [HttpGet("items")]
    public async Task<ActionResult<ApiResponse<PagedResult<ItemSummaryDto>>>> SearchItems(
        [FromQuery] Guid? cityId,
        [FromQuery] Guid? categoryId,
        [FromQuery] DateOnly? start,
        [FromQuery] DateOnly? end,
        [FromQuery] decimal? maxDailyRate,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var request = new ItemSearchRequest(cityId, categoryId, start, end, maxDailyRate, page, pageSize);
        var result = await catalog.SearchItemsAsync(request, ct);
        return Ok(ApiResponse<PagedResult<ItemSummaryDto>>.Ok(result));
    }

    [HttpGet("items/{id:guid}")]
    public async Task<ActionResult<ApiResponse<ItemDetailDto>>> GetItem(Guid id, CancellationToken ct)
    {
        var item = await catalog.GetItemAsync(id, ct);
        if (item is null)
            return NotFound(ApiResponse<ItemDetailDto>.Fail("Item not found"));
        return Ok(ApiResponse<ItemDetailDto>.Ok(item));
    }

    [HttpGet("items/{id:guid}/availability")]
    public async Task<ActionResult<ApiResponse<bool>>> CheckAvailability(
        Guid id,
        [FromQuery] DateOnly start,
        [FromQuery] DateOnly end,
        CancellationToken ct)
    {
        var available = await catalog.CheckAvailabilityAsync(id, start, end, ct);
        return Ok(ApiResponse<bool>.Ok(available));
    }
}
