using GearNear.Shared.Common;

namespace GearNear.Catalog.Contracts;

public record ItemSearchRequest(
    Guid? CityId,
    Guid? CategoryId,
    DateOnly? Start,
    DateOnly? End,
    decimal? MaxDailyRate,
    int Page = 1,
    int PageSize = 20);

public interface ICatalogService
{
    Task<IReadOnlyList<CityDto>> GetServiceableCitiesAsync(CancellationToken ct = default);
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<PagedResult<ItemSummaryDto>> SearchItemsAsync(ItemSearchRequest request, CancellationToken ct = default);
    Task<ItemDetailDto?> GetItemAsync(Guid itemId, CancellationToken ct = default);
    Task<bool> CheckAvailabilityAsync(Guid itemId, DateOnly start, DateOnly end, CancellationToken ct = default);
}
