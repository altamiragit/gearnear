using GearNear.Catalog.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Catalog.Infrastructure;

public class CatalogDbContext(DbContextOptions<CatalogDbContext> options) : DbContext(options)
{
    public DbSet<City> Cities => Set<City>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Item> Items => Set<Item>();
    public DbSet<ItemPhoto> ItemPhotos => Set<ItemPhoto>();
    public DbSet<ItemAvailabilityBlock> ItemAvailabilityBlocks => Set<ItemAvailabilityBlock>();
    public DbSet<SupplierProfile> SupplierProfiles => Set<SupplierProfile>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema("catalog");

        // Cities
        mb.Entity<City>(e =>
        {
            e.ToTable("cities", "catalog");
            e.HasKey(c => c.Id);
            e.Property(c => c.CountryCode).HasColumnName("country_code");
            e.Property(c => c.IsServiceable).HasColumnName("is_serviceable");
            e.Property(c => c.CreatedAt).HasColumnName("created_at");
            e.Property(c => c.Lat).HasColumnName("lat");
            e.Property(c => c.Lng).HasColumnName("lng");
            e.Property(c => c.Timezone).HasColumnName("timezone");
        });

        // Categories (self-referential)
        mb.Entity<Category>(e =>
        {
            e.ToTable("categories", "catalog");
            e.HasKey(c => c.Id);
            e.Property(c => c.ParentId).HasColumnName("parent_id");
            e.Property(c => c.DisplayOrder).HasColumnName("display_order");
            e.Property(c => c.DepositMinimum).HasColumnName("deposit_minimum");
            e.Property(c => c.RequiresIdVerifyAbove).HasColumnName("requires_id_verify_above");
            e.Property(c => c.IsActive).HasColumnName("is_active");
            e.Property(c => c.CreatedAt).HasColumnName("created_at");

            e.HasOne(c => c.Parent)
             .WithMany(c => c.Children)
             .HasForeignKey(c => c.ParentId)
             .IsRequired(false)
             .OnDelete(DeleteBehavior.Restrict);
        });

        // Items
        mb.Entity<Item>(e =>
        {
            e.ToTable("items", "catalog");
            e.HasKey(i => i.Id);
            e.Property(i => i.SupplierId).HasColumnName("supplier_id");
            e.Property(i => i.CityId).HasColumnName("city_id");
            e.Property(i => i.CategoryId).HasColumnName("category_id");
            e.Property(i => i.DailyRate).HasColumnName("daily_rate");
            e.Property(i => i.DepositAmount).HasColumnName("deposit_amount");
            e.Property(i => i.BufferDays).HasColumnName("buffer_days");
            e.Property(i => i.BookingType).HasColumnName("booking_type");
            e.Property(i => i.AvgRating).HasColumnName("avg_rating");
            e.Property(i => i.ReviewCount).HasColumnName("review_count");
            e.Property(i => i.IsActive).HasColumnName("is_active");
            e.Property(i => i.CreatedAt).HasColumnName("created_at");
            e.Property(i => i.UpdatedAt).HasColumnName("updated_at");
            e.Property(i => i.DeletedAt).HasColumnName("deleted_at");
            e.Property(i => i.Specs).HasColumnName("specs").HasColumnType("jsonb");

            e.HasQueryFilter(i => i.DeletedAt == null);

            e.HasOne(i => i.City)
             .WithMany(c => c.Items)
             .HasForeignKey(i => i.CityId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(i => i.Category)
             .WithMany(c => c.Items)
             .HasForeignKey(i => i.CategoryId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        // ItemPhotos
        mb.Entity<ItemPhoto>(e =>
        {
            e.ToTable("item_photos", "catalog");
            e.HasKey(p => p.Id);
            e.Property(p => p.ItemId).HasColumnName("item_id");
            e.Property(p => p.DisplayOrder).HasColumnName("display_order");
            e.Property(p => p.IsPrimary).HasColumnName("is_primary");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");

            e.HasOne(p => p.Item)
             .WithMany(i => i.Photos)
             .HasForeignKey(p => p.ItemId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // ItemAvailabilityBlocks
        mb.Entity<ItemAvailabilityBlock>(e =>
        {
            e.ToTable("item_availability_blocks", "catalog");
            e.HasKey(b => b.Id);
            e.Property(b => b.ItemId).HasColumnName("item_id");
            e.Property(b => b.BookingId).HasColumnName("booking_id");
            e.Property(b => b.BlockedDate).HasColumnName("blocked_date").HasColumnType("date");
            e.Property(b => b.QuantityBlocked).HasColumnName("quantity_blocked");
            e.Property(b => b.Reason).HasColumnName("reason").IsRequired();
            e.Property(b => b.CreatedBy).HasColumnName("created_by");
            e.Property(b => b.CreatedAt).HasColumnName("created_at");
            e.Property(b => b.UpdatedAt).HasColumnName("updated_at");

            e.HasOne(b => b.Item)
             .WithMany(i => i.AvailabilityBlocks)
             .HasForeignKey(b => b.ItemId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // SupplierProfiles (identity schema — Id is the profile PK, UserId is the FK to users)
        mb.Entity<SupplierProfile>(e =>
        {
            e.ToTable("supplier_profiles", "identity");
            e.HasKey(sp => sp.Id);
            e.Property(sp => sp.UserId).HasColumnName("user_id");
            e.Property(sp => sp.BusinessName).HasColumnName("business_name");
            e.Property(sp => sp.Description).HasColumnName("description");
            e.Property(sp => sp.VerificationLevel).HasColumnName("verification_level");
            e.Property(sp => sp.CreatedAt).HasColumnName("created_at");
            e.Property(sp => sp.UpdatedAt).HasColumnName("updated_at");
        });
    }
}
