namespace GearNear.Catalog.Contracts;

public record SupplierStatsDto(
    int TotalListings,
    int ActiveListings,
    int PendingBookings,
    int ActiveBookings,
    decimal TotalRevenue,
    decimal MonthRevenue,
    decimal? AvgRating,
    int TotalReviews);

public record SupplierBookingDto(
    Guid BookingId,
    string BookingRef,
    string Status,
    string RenterName,
    string ItemTitle,
    DateOnly RentalStart,
    DateOnly RentalEnd,
    decimal TotalAmount,
    DateTime CreatedAt);

public record CreateItemDto(
    string Title,
    string Description,
    string? Specs,
    decimal DailyRate,
    decimal DepositAmount,
    short BufferDays,
    string BookingType,
    Guid CityId,
    Guid CategoryId);

public record ToggleActiveDto(bool IsActive);

public record ItemPhotoDto(
    Guid PhotoId,
    Guid ItemId,
    string Url,
    int DisplayOrder,
    bool IsPrimary,
    DateTime CreatedAt);
