namespace GearNear.Notifications.Contracts;

public interface INotificationSender
{
    Task SendAsync(Guid notificationId, CancellationToken ct = default);
}
