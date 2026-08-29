using System.Text.Json;
using System.Text.RegularExpressions;
using GearNear.Notifications.Contracts;
using GearNear.Notifications.Domain;
using Hangfire;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Notifications.Infrastructure;

public class NotificationsService(NotificationsDbContext db, INotificationSender sender) : INotificationsService
{
    public async Task QueueNotificationAsync(SendNotificationRequest request, CancellationToken ct = default)
    {
        // Idempotency check
        var exists = await db.Notifications.AnyAsync(n => n.IdempotencyKey == request.IdempotencyKey, ct);
        if (exists) return;

        // Load template
        var template = await db.Templates.FirstOrDefaultAsync(
            t => t.EventType == request.EventType && t.Channel == request.Channel && t.Locale == "en-US" && t.IsActive, ct);

        string? interpolatedBodyText = null;
        string? interpolatedBodyHtml = null;

        if (template is not null)
        {
            interpolatedBodyText = Interpolate(template.BodyText, request.TemplateVariables);
            interpolatedBodyHtml = Interpolate(template.BodyHtml, request.TemplateVariables);
        }

        var notification = new Notification
        {
            Id = Guid.NewGuid(),
            UserId = request.UserId,
            BookingId = request.BookingId,
            EventType = request.EventType,
            Channel = request.Channel,
            Payload = JsonSerializer.Serialize(request.TemplateVariables),
            Status = "pending",
            IdempotencyKey = request.IdempotencyKey,
            CreatedAt = DateTime.UtcNow
        };

        db.Notifications.Add(notification);
        await db.SaveChangesAsync(ct);

        BackgroundJob.Enqueue<INotificationSender>(s => s.SendAsync(notification.Id, default));
    }

    public async Task<IReadOnlyList<NotificationDto>> GetUserNotificationsAsync(Guid userId, int limit = 20, CancellationToken ct = default)
    {
        var notifications = await db.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(limit)
            .ToListAsync(ct);

        return notifications.Select(n => new NotificationDto(n.Id, n.UserId, n.EventType, n.Channel, n.Status, n.SentAt, n.CreatedAt)).ToList();
    }

    private static string? Interpolate(string? template, Dictionary<string, string> variables)
    {
        if (template is null) return null;
        return Regex.Replace(template, @"\{\{(\w+)\}\}", m =>
            variables.TryGetValue(m.Groups[1].Value, out var val) ? val : m.Value);
    }
}
