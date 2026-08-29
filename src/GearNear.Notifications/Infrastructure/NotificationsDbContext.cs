using GearNear.Notifications.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Notifications.Infrastructure;

public class NotificationsDbContext(DbContextOptions<NotificationsDbContext> options) : DbContext(options)
{
    public DbSet<NotificationTemplate> Templates => Set<NotificationTemplate>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("notifications");

        modelBuilder.Entity<NotificationTemplate>(e =>
        {
            e.ToTable("templates");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.EventType).HasColumnName("event_type");
            e.Property(x => x.Channel).HasColumnName("channel");
            e.Property(x => x.Locale).HasColumnName("locale");
            e.Property(x => x.Subject).HasColumnName("subject");
            e.Property(x => x.BodyHtml).HasColumnName("body_html");
            e.Property(x => x.BodyText).HasColumnName("body_text");
            e.Property(x => x.IsActive).HasColumnName("is_active");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        modelBuilder.Entity<Notification>(e =>
        {
            e.ToTable("notifications");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.UserId).HasColumnName("user_id");
            e.Property(x => x.BookingId).HasColumnName("booking_id");
            e.Property(x => x.EventType).HasColumnName("event_type");
            e.Property(x => x.Channel).HasColumnName("channel");
            e.Property(x => x.Payload).HasColumnName("payload").HasColumnType("jsonb");
            e.Property(x => x.Status).HasColumnName("status");
            e.Property(x => x.SentAt).HasColumnName("sent_at");
            e.Property(x => x.FailedReason).HasColumnName("failed_reason");
            e.Property(x => x.IdempotencyKey).HasColumnName("idempotency_key");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.HasIndex(x => x.IdempotencyKey).IsUnique();
        });
    }
}
