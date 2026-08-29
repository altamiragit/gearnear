using GearNear.Shared.Common;

namespace GearNear.Catalog.Contracts;

public interface ISupplierService
{
    /// <summary>Resolves the supplier_profiles PK for a user id. Tables key off the profile, never the user.</summary>
    Task<Guid> GetProfileIdAsync(Guid userId, CancellationToken ct = default);

    Task<SupplierStatsDto> GetStatsAsync(Guid supplierId, CancellationToken ct = default);
    Task<PagedResult<ItemSummaryDto>> GetListingsAsync(Guid supplierId, int page, int pageSize, CancellationToken ct = default);
    Task<Guid> CreateListingAsync(Guid supplierId, CreateItemDto dto, CancellationToken ct = default);
    Task ToggleListingActiveAsync(Guid supplierId, Guid itemId, bool isActive, CancellationToken ct = default);
    Task<PagedResult<SupplierBookingDto>> GetBookingsAsync(Guid supplierId, int page, int pageSize, string? status, CancellationToken ct = default);
    Task ConfirmBookingAsync(Guid supplierId, Guid bookingId, CancellationToken ct = default);
    Task DeclineBookingAsync(Guid supplierId, Guid bookingId, CancellationToken ct = default);
    Task<ItemPhotoDto> AddPhotoAsync(Guid supplierId, Guid itemId, Stream content, string fileName, string contentType, CancellationToken ct = default);
    Task DeletePhotoAsync(Guid supplierId, Guid itemId, Guid photoId, CancellationToken ct = default);
    Task<IReadOnlyList<ItemPhotoDto>> GetPhotosAsync(Guid supplierId, Guid itemId, CancellationToken ct = default);
}
