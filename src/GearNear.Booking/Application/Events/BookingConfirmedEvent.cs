using MediatR;

namespace GearNear.Booking.Application.Events;

public record BookingConfirmedEvent(
    Guid BookingId,
    Guid RenterId,
    Guid SupplierId,
    Guid CityId,
    DateOnly RentalStart,
    DateOnly RentalEnd) : INotification;
