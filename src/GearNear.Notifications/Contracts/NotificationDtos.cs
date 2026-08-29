namespace GearNear.Notifications.Contracts;

public record SendNotificationRequest(
    Guid UserId,
    Guid? BookingId,
    string EventType,
    string Channel,
    string IdempotencyKey,
    Dictionary<string, string> TemplateVariables);

public record NotificationDto(Guid Id, Guid UserId, string EventType, string Channel, string Status, DateTime? SentAt, DateTime CreatedAt);
