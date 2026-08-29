using GearNear.Payments.Domain;
using Microsoft.EntityFrameworkCore;

namespace GearNear.Payments.Infrastructure;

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
            e.Property(p => p.Id).HasColumnName("id");
            e.Property(p => p.BookingId).HasColumnName("booking_id");
            e.Property(p => p.StripePaymentIntentId).HasColumnName("stripe_payment_intent_id");
            e.HasIndex(p => p.StripePaymentIntentId).IsUnique();
            e.Property(p => p.Amount).HasColumnName("amount").HasPrecision(10, 2);
            e.Property(p => p.Currency).HasColumnName("currency").HasMaxLength(3);
            e.Property(p => p.Status).HasColumnName("status").HasMaxLength(30);
            e.Property(p => p.PlatformFee).HasColumnName("platform_fee").HasPrecision(10, 2);
            e.Property(p => p.StripeFee).HasColumnName("stripe_fee").HasPrecision(10, 2);
            e.Property(p => p.NetAmount).HasColumnName("net_amount").HasPrecision(10, 2);
            e.Property(p => p.Metadata).HasColumnName("metadata").HasColumnType("jsonb");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");
            e.Property(p => p.UpdatedAt).HasColumnName("updated_at");
        });

        mb.Entity<Payout>(e =>
        {
            e.ToTable("payouts", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.Id).HasColumnName("id");
            e.Property(p => p.BookingId).HasColumnName("booking_id");
            e.Property(p => p.SupplierId).HasColumnName("supplier_id");
            e.Property(p => p.GrossAmount).HasColumnName("gross_amount").HasPrecision(10, 2);
            e.Property(p => p.PlatformFee).HasColumnName("platform_fee").HasPrecision(10, 2);
            e.Property(p => p.StripeFee).HasColumnName("stripe_fee").HasPrecision(10, 2);
            e.Property(p => p.NetAmount).HasColumnName("net_amount").HasPrecision(10, 2);
            e.Property(p => p.StripeTransferId).HasColumnName("stripe_transfer_id");
            e.Property(p => p.Status).HasColumnName("status").HasMaxLength(20);
            e.Property(p => p.ScheduledFor).HasColumnName("scheduled_for");
            e.Property(p => p.PaidAt).HasColumnName("paid_at");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");
        });

        mb.Entity<DamageClaim>(e =>
        {
            e.ToTable("damage_claims", "payments");
            e.HasKey(d => d.Id);
            e.Property(d => d.Id).HasColumnName("id");
            e.Property(d => d.BookingId).HasColumnName("booking_id");
            e.Property(d => d.SupplierId).HasColumnName("supplier_id");
            e.Property(d => d.Description).HasColumnName("description").IsRequired();
            e.Property(d => d.ClaimedAmount).HasColumnName("claimed_amount").HasPrecision(10, 2);
            e.Property(d => d.ApprovedAmount).HasColumnName("approved_amount").HasPrecision(10, 2);
            e.Property(d => d.Status).HasColumnName("status").HasMaxLength(20);
            e.Property(d => d.DisputeId).HasColumnName("dispute_id");
            e.Property(d => d.CreatedAt).HasColumnName("created_at");
            e.Property(d => d.UpdatedAt).HasColumnName("updated_at");

            e.HasMany(d => d.Evidence)
             .WithOne(ev => ev.Claim)
             .HasForeignKey(ev => ev.DamageClaimId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<DamageClaimEvidence>(e =>
        {
            e.ToTable("damage_claim_evidence", "payments");
            e.HasKey(ev => ev.Id);
            e.Property(ev => ev.Id).HasColumnName("id");
            e.Property(ev => ev.DamageClaimId).HasColumnName("damage_claim_id");
            e.Property(ev => ev.Url).HasColumnName("url").IsRequired();
            e.Property(ev => ev.UploadedAt).HasColumnName("uploaded_at");
        });

        mb.Entity<Promotion>(e =>
        {
            e.ToTable("promotions", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.Id).HasColumnName("id");
            e.Property(p => p.Code).HasColumnName("code").IsRequired();
            e.HasIndex(p => p.Code).IsUnique();
            e.Property(p => p.DiscountType).HasColumnName("discount_type").HasMaxLength(20);
            e.Property(p => p.DiscountValue).HasColumnName("discount_value").HasPrecision(10, 2);
            e.Property(p => p.MinOrderAmount).HasColumnName("min_order_amount").HasPrecision(10, 2);
            e.Property(p => p.MaxUses).HasColumnName("max_uses");
            e.Property(p => p.UsedCount).HasColumnName("used_count");
            e.Property(p => p.ValidFrom).HasColumnName("valid_from");
            e.Property(p => p.ValidUntil).HasColumnName("valid_until");
            e.Property(p => p.IsActive).HasColumnName("is_active");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");
        });

        mb.Entity<PlatformFeeConfig>(e =>
        {
            e.ToTable("platform_fee_configs", "payments");
            e.HasKey(p => p.Id);
            e.Property(p => p.Id).HasColumnName("id");
            e.Property(p => p.FeePercentage).HasColumnName("fee_percentage").HasPrecision(5, 4);
            e.Property(p => p.EffectiveFrom).HasColumnName("effective_from");
            e.Property(p => p.CreatedBy).HasColumnName("created_by");
            e.Property(p => p.CreatedAt).HasColumnName("created_at");
        });
    }
}
