using MediatR;

namespace GearNear.Booking.Application.Events;

public record BookingDraftCreatedEvent(Guid BookingId, Guid RenterId, DateTime HoldExpiresAt) : INotification;
