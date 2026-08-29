namespace GearNear.Notifications.Domain;

public class NotificationTemplate
{
    public Guid Id { get; set; }
    public string EventType { get; set; } = null!;
    public string Channel { get; set; } = null!;
    public string Locale { get; set; } = "en-US";
    public string? Subject { get; set; }
    public string? BodyHtml { get; set; }
    public string? BodyText { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}
