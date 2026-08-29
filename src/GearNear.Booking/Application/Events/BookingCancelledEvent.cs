using MediatR;

namespace GearNear.Booking.Application.Events;

public record BookingCancelledEvent(
    Guid BookingId,
    Guid RenterId,
    string Reason) : INotification;
