namespace GearNear.Notifications.Contracts;

public interface INotificationsService
{
    Task QueueNotificationAsync(SendNotificationRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<NotificationDto>> GetUserNotificationsAsync(Guid userId, int limit = 20, CancellationToken ct = default);
}
