using GearNear.Admin.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Admin.Infrastructure;

public class AdminDbContext(DbContextOptions<AdminDbContext> options) : DbContext(options)
{
    public DbSet<Dispute> Disputes => Set<Dispute>();
    public DbSet<FeatureFlag> FeatureFlags => Set<FeatureFlag>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema("admin");

        mb.Entity<Dispute>(e =>
        {
            e.ToTable("disputes", "admin");
            e.HasKey(d => d.Id);
        });

        mb.Entity<FeatureFlag>(e =>
        {
            e.ToTable("feature_flags", "admin");
            e.HasKey(f => f.Key);
        });

        mb.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_log", "admin");
            e.HasKey(a => a.Id);
            e.Property(a => a.OldValue).HasColumnType("jsonb");
            e.Property(a => a.NewValue).HasColumnType("jsonb");
            e.Property(a => a.IpAddress).HasColumnName("ip_address");
            e.Property(a => a.UserAgent).HasColumnName("user_agent");
            e.Property(a => a.EntityType).HasColumnName("entity_type");
            e.Property(a => a.EntityId).HasColumnName("entity_id");
            e.Property(a => a.EntityKey).HasColumnName("entity_key");
            e.Property(a => a.ActorId).HasColumnName("actor_id");
            e.Property(a => a.CreatedAt).HasColumnName("created_at");
        });
    }
}
