using GearNear.Reviews.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Reviews.Infrastructure;

public class ReviewsDbContext(DbContextOptions<ReviewsDbContext> options) : DbContext(options)
{
    public DbSet<Review> Reviews => Set<Review>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("reviews");

        modelBuilder.Entity<Review>(e =>
        {
            e.ToTable("reviews");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.BookingId).HasColumnName("booking_id");
            e.Property(x => x.ReviewerId).HasColumnName("reviewer_id");
            e.Property(x => x.RevieweeType).HasColumnName("reviewee_type");
            e.Property(x => x.RevieweeId).HasColumnName("reviewee_id");
            e.Property(x => x.RatingOverall).HasColumnName("rating_overall");
            e.Property(x => x.RatingDescription).HasColumnName("rating_description");
            e.Property(x => x.RatingCondition).HasColumnName("rating_condition");
            e.Property(x => x.RatingDelivery).HasColumnName("rating_delivery");
            e.Property(x => x.RatingCommunication).HasColumnName("rating_communication");
            e.Property(x => x.Body).HasColumnName("body");
            e.Property(x => x.SupplierResponse).HasColumnName("supplier_response");
            e.Property(x => x.SupplierRespondedAt).HasColumnName("supplier_responded_at");
            e.Property(x => x.IsVisible).HasColumnName("is_visible");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.HasIndex(r => new { r.BookingId, r.ReviewerId, r.RevieweeType }).IsUnique();
        });
    }
}
