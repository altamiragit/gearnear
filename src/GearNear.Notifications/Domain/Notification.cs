namespace GearNear.Notifications.Domain;

public class Notification
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid? BookingId { get; set; }
    public string EventType { get; set; } = null!;
    public string Channel { get; set; } = null!;
    public string Payload { get; set; } = "{}";
    public string Status { get; set; } = "pending";
    public DateTime? SentAt { get; set; }
    public string? FailedReason { get; set; }
    public string IdempotencyKey { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}
