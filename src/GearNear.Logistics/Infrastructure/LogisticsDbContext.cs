using GearNear.Logistics.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Logistics.Infrastructure;

public class LogisticsDbContext(DbContextOptions<LogisticsDbContext> options) : DbContext(options)
{
    public DbSet<DeliverySlotTemplate> DeliverySlotTemplates => Set<DeliverySlotTemplate>();
    public DbSet<Delivery> Deliveries => Set<Delivery>();
    public DbSet<DriverLocation> DriverLocations => Set<DriverLocation>();
    public DbSet<DriverProfile> DriverProfiles => Set<DriverProfile>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("logistics");

        // Column names come from UseSnakeCaseNamingConvention(); only non-obvious
        // mappings (jsonb, time, cross-schema tables) are declared explicitly.

        modelBuilder.Entity<DeliverySlotTemplate>(e =>
        {
            e.ToTable("delivery_slot_templates");
            e.HasKey(x => x.Id);
            e.Property(x => x.SlotStart).HasColumnType("time");
            e.Property(x => x.SlotEnd).HasColumnType("time");
        });

        modelBuilder.Entity<Delivery>(e =>
        {
            e.ToTable("deliveries");
            e.HasKey(x => x.Id);
            e.Property(x => x.AddressSnapshot).HasColumnType("jsonb");
            e.Property(x => x.ScheduledWindowStart).HasColumnType("time");
            e.Property(x => x.ScheduledWindowEnd).HasColumnType("time");
        });

        modelBuilder.Entity<DriverLocation>(e =>
        {
            e.ToTable("driver_locations");
            e.HasKey(x => new { x.DriverId, x.RecordedAt });
        });

        modelBuilder.Entity<DriverProfile>(e =>
        {
            // Lives in the identity schema; read-only from this module.
            e.ToTable("driver_profiles", "identity");
            e.HasKey(x => x.Id);
        });
    }
}
