using GearNear.Payments.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Payments.Infrastructure;

// Column names come from UseSnakeCaseNamingConvention(); HasColumnName appears only
// where the real column diverges from the convention. Do not add overrides that
// restate the convention — they hide drift rather than prevent it.
public class PaymentsDbContext(DbContextOptions<PaymentsDbContext> options) : DbContext(options)
{
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Payout> Payouts => Set<Payout>();
    public DbSet<DamageClaim> DamageClaims => Set<DamageClaim>();
    public DbSet<DamageClaimEvidence> DamageClaimEvidences => Set<DamageClaimEvidence>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<PlatformFeeConfig> PlatformFeeConfigs => Set<PlatformFeeConfig>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema("payments");

        mb.Entity<Payment>(e =>
        {
            e.ToTable("payments", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.Type).HasMaxLength(30).IsRequired();
            e.Property(p => p.Amount).HasPrecision(10, 2);
            e.Property(p => p.Currency).HasMaxLength(3);
            e.Property(p => p.Status).HasMaxLength(30);
            e.HasIndex(p => p.StripeIntentId).IsUnique();
        });

        mb.Entity<Payout>(e =>
        {
            e.ToTable("payouts", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.GrossAmount).HasPrecision(10, 2);
            e.Property(p => p.PlatformFee).HasPrecision(10, 2);
            e.Property(p => p.NetAmount).HasPrecision(10, 2);
            e.Property(p => p.Status).HasMaxLength(20);
        });

        mb.Entity<DamageClaim>(e =>
        {
            e.ToTable("damage_claims", "payments");
            e.HasKey(d => d.Id);
            e.Property(d => d.Description).IsRequired();
            e.Property(d => d.ClaimedAmount).HasPrecision(10, 2);
            e.Property(d => d.AdminRulingAmount).HasPrecision(10, 2);
            e.Property(d => d.Status).HasMaxLength(20);

            e.HasMany(d => d.Evidence)
             .WithOne(ev => ev.Claim)
             .HasForeignKey(ev => ev.DamageClaimId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<DamageClaimEvidence>(e =>
        {
            e.ToTable("damage_claim_evidence", "payments");
            e.HasKey(ev => ev.Id);
            e.Property(ev => ev.PhotoUrl).IsRequired();
        });

        mb.Entity<Promotion>(e =>
        {
            e.ToTable("promotions", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.Code).IsRequired();
            e.HasIndex(p => p.Code).IsUnique();
            e.Property(p => p.DiscountType).HasMaxLength(20);
            e.Property(p => p.DiscountValue).HasPrecision(10, 2);
            e.Property(p => p.MinOrderAmount).HasColumnName("min_booking_value").HasPrecision(10, 2);
            e.Property(p => p.UsedCount).HasColumnName("uses_count");
        });

        mb.Entity<PlatformFeeConfig>(e =>
        {
            // Singular: the table is payments.platform_fee_config.
            e.ToTable("platform_fee_config", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.FeePercentage).HasPrecision(5, 4);
        });
    }
}
