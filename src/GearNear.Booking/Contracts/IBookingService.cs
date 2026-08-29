using GearNear.Shared.Common;

namespace GearNear.Booking.Contracts;

public record CreateBookingRequest(
    Guid RenterId,
    Guid SupplierId,
    Guid CityId,
    DateOnly RentalStart,
    DateOnly RentalEnd,
    IReadOnlyList<BookingItemRequest> Items,
    string DeliveryHotelName,
    string DeliveryAddress);

public record BookingItemRequest(Guid ItemId, int Quantity);

public record BookingDraft(
    Guid BookingId,
    string BookingRef,
    string Status,
    DateOnly RentalStart,
    DateOnly RentalEnd,
    decimal Subtotal,
    decimal DepositTotal,
    decimal PlatformFee,
    decimal TotalAmount,
    DateTime HoldExpiresAt,
    IReadOnlyList<BookingItemDetail> Items);

public record BookingItemDetail(
    Guid ItemId,
    string ItemTitle,
    decimal DailyRate,
    decimal Deposit,
    int Quantity,
    decimal LineTotal);

public record BookingDetail(
    Guid BookingId,
    string BookingRef,
    Guid RenterId,
    string Status,
    DateOnly RentalStart,
    DateOnly RentalEnd,
    decimal TotalAmount,
    DateTime CreatedAt);

public record BookingSummary(
    Guid BookingId,
    string BookingRef,
    string ItemName,
    int ItemCount,
    DateOnly RentalStart,
    DateOnly RentalEnd,
    decimal TotalAmount,
    string Status,
    DateTime CreatedAt);

public record CancelBookingRequest(string Reason);

public interface IBookingService
{
    Task<BookingDraft> CreateDraftAsync(CreateBookingRequest request, CancellationToken ct);
    Task<BookingDetail> ConfirmBookingAsync(Guid bookingId, CancellationToken ct);
    Task CancelBookingAsync(Guid bookingId, Guid cancelledBy, string reason, CancellationToken ct);
    Task<BookingDetail?> GetBookingAsync(Guid bookingId, CancellationToken ct);
    Task<PagedResult<BookingSummary>> GetRenterBookingsAsync(Guid renterId, int page, int pageSize, CancellationToken ct);
}
