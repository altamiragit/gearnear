using GearNear.Notifications.Contracts;
using Microsoft.Extensions.Logging;

namespace GearNear.Notifications.Infrastructure;

public class StubNotificationSender(NotificationsDbContext db, ILogger<StubNotificationSender> logger) : INotificationSender
{
    public async Task SendAsync(Guid notificationId, CancellationToken ct = default)
    {
        var notification = await db.Notifications.FindAsync([notificationId], ct);
        if (notification is null) return;
        logger.LogInformation("STUB: would send {Channel} notification {Id} for event {EventType}",
            notification.Channel, notificationId, notification.EventType);
        notification.Status = "sent";
        notification.SentAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }
}
