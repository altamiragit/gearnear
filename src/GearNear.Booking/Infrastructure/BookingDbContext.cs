using GearNear.Booking.Domain;
using Microsoft.EntityFrameworkCore;
using BookingEntity = GearNear.Booking.Domain.Booking;

namespace GearNear.Booking.Infrastructure;

public class BookingDbContext(DbContextOptions<BookingDbContext> options) : DbContext(options)
{
    public DbSet<BookingEntity> Bookings => Set<BookingEntity>();
    public DbSet<BookingItem> BookingItems => Set<BookingItem>();
    public DbSet<BookingStatusHistory> BookingStatusHistories => Set<BookingStatusHistory>();
    public DbSet<BookingHold> BookingHolds => Set<BookingHold>();
    public DbSet<PlatformFeeConfig> PlatformFeeConfigs => Set<PlatformFeeConfig>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema("booking");

        mb.Entity<BookingEntity>(e =>
        {
            e.ToTable("bookings", "booking");
            e.HasKey(b => b.Id);
            e.Property(b => b.BookingRef).HasColumnName("reference").IsRequired();
            e.Property(b => b.RenterId).HasColumnName("renter_id");
            e.Property(b => b.SupplierId).HasColumnName("supplier_id");
            e.Property(b => b.CityId).HasColumnName("city_id");
            e.Property(b => b.Status).HasColumnName("status").HasMaxLength(50);
            e.Property(b => b.RentalStart).HasColumnName("rental_start").HasColumnType("date");
            e.Property(b => b.RentalEnd).HasColumnName("rental_end").HasColumnType("date");
            e.Property(b => b.Subtotal).HasColumnName("subtotal").HasPrecision(10, 2);
            e.Property(b => b.DepositTotal).HasColumnName("deposit_amount").HasPrecision(10, 2);
            e.Property(b => b.PlatformFee).HasColumnName("platform_fee_amount").HasPrecision(10, 2);
            e.Property(b => b.TotalAmount).HasColumnName("total_rental_amount").HasPrecision(10, 2);
            e.Property(b => b.DeliveryHotelName).HasColumnName("delivery_hotel_name");
            e.Property(b => b.DeliveryAddress).HasColumnName("delivery_address");
            // jsonb, not text: without the explicit type Npgsql sends text and
            // Postgres rejects the insert with 42804.
            e.Property(b => b.CancellationPolicySnapshot)
             .HasColumnName("cancellation_policy_snapshot").HasColumnType("jsonb");
            e.Property(b => b.HoldExpiresAt).HasColumnName("hold_expires_at");
            e.Property(b => b.CancelledAt).HasColumnName("cancelled_at");
            e.Property(b => b.CancellationReason).HasColumnName("cancellation_reason");
            e.Property(b => b.CreatedAt).HasColumnName("created_at");
            e.Property(b => b.UpdatedAt).HasColumnName("updated_at");

            e.HasMany(b => b.Items)
             .WithOne(i => i.Booking)
             .HasForeignKey(i => i.BookingId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasMany(b => b.StatusHistory)
             .WithOne()
             .HasForeignKey(h => h.BookingId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<BookingItem>(e =>
        {
            e.ToTable("booking_items", "booking");
            e.HasKey(i => i.Id);
            e.Property(i => i.BookingId).HasColumnName("booking_id");
            e.Property(i => i.ItemId).HasColumnName("item_id");
            e.Property(i => i.ItemTitleSnapshot).HasColumnName("item_title_snapshot").IsRequired();
            e.Property(i => i.UnitDailyRate).HasColumnName("unit_daily_rate").HasPrecision(10, 2);
            e.Property(i => i.RentalDays).HasColumnName("rental_days");
            e.Property(i => i.Quantity).HasColumnName("quantity");
            e.Property(i => i.Subtotal).HasColumnName("subtotal").HasPrecision(10, 2);
            e.Property(i => i.CreatedAt).HasColumnName("created_at");
        });

        mb.Entity<BookingStatusHistory>(e =>
        {
            e.ToTable("booking_status_history", "booking");
            e.HasKey(h => h.Id);
            e.Property(h => h.BookingId).HasColumnName("booking_id");
            e.Property(h => h.FromStatus).HasColumnName("from_status").HasMaxLength(50);
            e.Property(h => h.ToStatus).HasColumnName("to_status").HasMaxLength(50).IsRequired();
            e.Property(h => h.ChangedBy).HasColumnName("changed_by");
            e.Property(h => h.Note).HasColumnName("note");
            e.Property(h => h.CreatedAt).HasColumnName("created_at");
        });

        mb.Entity<BookingHold>(e =>
        {
            e.ToTable("booking_holds", "booking");
            e.HasKey(h => new { h.ItemId, h.BookingDate });
            e.Property(h => h.ItemId).HasColumnName("item_id");
            e.Property(h => h.BookingDate).HasColumnName("booking_date").HasColumnType("date");
            e.Property(h => h.BookingId).HasColumnName("booking_id");
            e.Property(h => h.ExpiresAt).HasColumnName("expires_at");
        });

        mb.Entity<PlatformFeeConfig>(e =>
        {
            // Singular: the table is payments.platform_fee_config.
            e.ToTable("platform_fee_config", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.FeePercentage).HasColumnName("fee_percentage").HasPrecision(5, 4);
            e.Property(p => p.EffectiveFrom).HasColumnName("effective_from");
            e.Property(p => p.CreatedBy).HasColumnName("created_by");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");
        });
    }
}
