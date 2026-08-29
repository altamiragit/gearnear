namespace GearNear.Catalog.Contracts;

public record CityDto(Guid Id, string Name, string CountryCode, string Timezone, decimal Lat, decimal Lng);

public record CategoryDto(
    Guid Id,
    Guid? ParentId,
    string Name,
    string Slug,
    short DisplayOrder,
    decimal DepositMinimum,
    decimal? RequiresIdVerifyAbove,
    List<CategoryDto> Children);

public record ItemSummaryDto(
    Guid Id,
    string Title,
    decimal DailyRate,
    decimal DepositAmount,
    string BookingType,
    decimal? AvgRating,
    int ReviewCount,
    string? PrimaryPhotoUrl,
    Guid CityId,
    Guid CategoryId,
    Guid SupplierId);

public record ItemDetailDto(
    Guid Id,
    string Title,
    string Description,
    string? Specs,
    decimal DailyRate,
    decimal DepositAmount,
    short BufferDays,
    string BookingType,
    decimal? AvgRating,
    int ReviewCount,
    Guid CityId,
    string CityName,
    Guid CategoryId,
    string CategoryName,
    Guid SupplierId,
    string? SupplierBusinessName,
    string? SupplierVerificationLevel,
    List<PhotoDto> Photos);

public record PhotoDto(Guid Id, string Url, bool IsPrimary, short DisplayOrder);
