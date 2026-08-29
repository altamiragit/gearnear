using GearNear.Shared.Common;

namespace GearNear.Reviews.Contracts;

public interface IReviewsService
{
    Task<ReviewDto> CreateReviewAsync(CreateReviewRequest request, CancellationToken ct = default);
    Task<ReviewDto> AddSupplierResponseAsync(AddSupplierResponseRequest request, CancellationToken ct = default);
    Task<PagedResult<ReviewDto>> GetReviewsForEntityAsync(Guid revieweeId, string revieweeType, int page, int pageSize, CancellationToken ct = default);
    Task<ReviewDto?> GetReviewAsync(Guid reviewId, CancellationToken ct = default);
}
