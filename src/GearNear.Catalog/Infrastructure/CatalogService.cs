using GearNear.Catalog.Contracts;
using GearNear.Catalog.Domain;
using GearNear.Shared.Common;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Catalog.Infrastructure;

public sealed class CatalogService(CatalogDbContext db) : ICatalogService
{
    public async Task<IReadOnlyList<CityDto>> GetServiceableCitiesAsync(CancellationToken ct = default)
    {
        var cities = await db.Cities
            .Where(c => c.IsServiceable)
            .OrderBy(c => c.Name)
            .Select(c => new CityDto(c.Id, c.Name, c.CountryCode, c.Timezone, c.Lat, c.Lng))
            .ToListAsync(ct);

        return cities;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        var all = await db.Categories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(ct);

        // Build tree from flat list
        var lookup = all.ToDictionary(c => c.Id);

        CategoryDto ToDto(Category c) => new(
            c.Id,
            c.ParentId,
            c.Name,
            c.Slug,
            c.DisplayOrder,
            c.DepositMinimum,
            c.RequiresIdVerifyAbove,
            all.Where(child => child.ParentId == c.Id)
               .OrderBy(child => child.DisplayOrder)
               .Select(ToDto)
               .ToList());

        return all
            .Where(c => c.ParentId == null)
            .Select(ToDto)
            .ToList();
    }

    public async Task<PagedResult<ItemSummaryDto>> SearchItemsAsync(ItemSearchRequest request, CancellationToken ct = default)
    {
        var query = db.Items
            .Include(i => i.Photos)
            .Where(i => i.IsActive)
            .AsQueryable();

        if (request.CityId.HasValue)
            query = query.Where(i => i.CityId == request.CityId.Value);

        if (request.CategoryId.HasValue)
        {
            var catId = request.CategoryId.Value;
            // Include items directly in category or in subcategories (one level)
            query = query.Where(i =>
                i.CategoryId == catId ||
                db.Categories.Any(child => child.ParentId == catId && child.Id == i.CategoryId));
        }

        if (request.MaxDailyRate.HasValue)
            query = query.Where(i => i.DailyRate <= request.MaxDailyRate.Value);

        if (request.Start.HasValue && request.End.HasValue)
        {
            var start = request.Start.Value;
            var end = request.End.Value;

            // Unavailable only when every unit is blocked on some date in the range —
            // several rows can block one date, so they have to be summed per date.
            query = query.Where(i => !db.ItemAvailabilityBlocks
                .Where(b => b.ItemId == i.Id && b.BlockedDate >= start && b.BlockedDate <= end)
                .GroupBy(b => b.BlockedDate)
                .Any(g => g.Sum(x => x.QuantityBlocked) >= i.Quantity));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(i => i.AvgRating)
            .ThenByDescending(i => i.CreatedAt)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync(ct);

        var dtos = items.Select(i => new ItemSummaryDto(
            i.Id,
            i.Title,
            i.DailyRate,
            i.DepositAmount,
            i.BookingType,
            i.AvgRating,
            i.ReviewCount,
            i.Photos.FirstOrDefault(p => p.IsPrimary)?.Url
                ?? i.Photos.OrderBy(p => p.DisplayOrder).FirstOrDefault()?.Url,
            i.CityId,
            i.CategoryId,
            i.SupplierId
        )).ToList();

        return new PagedResult<ItemSummaryDto>(dtos, totalCount, request.Page, request.PageSize);
    }

    public async Task<ItemDetailDto?> GetItemAsync(Guid itemId, CancellationToken ct = default)
    {
        var item = await db.Items
            .Include(i => i.Photos)
            .Include(i => i.City)
            .Include(i => i.Category)
            .FirstOrDefaultAsync(i => i.Id == itemId, ct);

        if (item is null)
            return null;

        var supplier = await db.SupplierProfiles
            .FirstOrDefaultAsync(sp => sp.Id == item.SupplierId, ct);

        return new ItemDetailDto(
            item.Id,
            item.Title,
            item.Description,
            item.Specs,
            item.DailyRate,
            item.DepositAmount,
            item.BufferDays,
            item.BookingType,
            item.AvgRating,
            item.ReviewCount,
            item.CityId,
            item.City.Name,
            item.CategoryId,
            item.Category.Name,
            item.SupplierId,
            supplier?.BusinessName,
            supplier?.VerificationLevel,
            item.Photos
                .OrderBy(p => p.DisplayOrder)
                .Select(p => new PhotoDto(p.Id, p.Url, p.IsPrimary, p.DisplayOrder))
                .ToList()
        );
    }

    public async Task<bool> CheckAvailabilityAsync(Guid itemId, DateOnly start, DateOnly end, CancellationToken ct = default)
    {
        var item = await db.Items
            .Where(i => i.Id == itemId)
            .Select(i => new { i.BufferDays, i.Quantity })
            .FirstOrDefaultAsync(ct);

        if (item is null)
            return false;

        var effectiveStart = start.AddDays(-item.BufferDays);
        var effectiveEnd = end.AddDays(item.BufferDays);

        var blockedPerDate = await db.ItemAvailabilityBlocks
            .Where(b => b.ItemId == itemId && b.BlockedDate >= effectiveStart && b.BlockedDate <= effectiveEnd)
            .GroupBy(b => b.BlockedDate)
            .Select(g => g.Sum(x => x.QuantityBlocked))
            .ToListAsync(ct);

        // Available while at least one unit is free on every date in the range.
        return !blockedPerDate.Any(blocked => blocked >= item.Quantity);
    }
}
