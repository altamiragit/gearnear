using GearNear.Booking.Infrastructure;
using GearNear.Payments.Contracts;
using GearNear.Payments.Domain;
using GearNear.Shared.Events;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Stripe;
using DomainPayout = GearNear.Payments.Domain.Payout;

namespace GearNear.Payments.Infrastructure;

public class PaymentsService(
    PaymentsDbContext db,
    BookingDbContext bookingDb,
    IConfiguration config,
#pragma warning disable IDE0060
    IEventBus eventBus) : IPaymentsService
#pragma warning restore IDE0060
{
    public async Task<PaymentIntentResult> CreatePaymentIntentAsync(
        CreatePaymentIntentRequest request, CancellationToken ct = default)
    {
        var booking = await bookingDb.Bookings
            .FirstOrDefaultAsync(b => b.Id == request.BookingId, ct)
            ?? throw new InvalidOperationException($"Booking {request.BookingId} not found.");

        if (booking.Status != "confirmed")
            throw new InvalidOperationException($"Booking {request.BookingId} is not in 'confirmed' status (current: {booking.Status}).");

        var feeConfig = await db.PlatformFeeConfigs
            .OrderByDescending(f => f.EffectiveFrom)
            .FirstAsync(ct);

        var options = new PaymentIntentCreateOptions
        {
            Amount = (long)(booking.TotalAmount * 100), // Stripe uses cents
            Currency = request.Currency,
            Metadata = new Dictionary<string, string>
            {
                ["booking_id"] = booking.Id.ToString(),
                ["booking_ref"] = booking.BookingRef
            },
            AutomaticPaymentMethods = new PaymentIntentAutomaticPaymentMethodsOptions { Enabled = true }
        };

        var intentService = new PaymentIntentService();
        var intent = await intentService.CreateAsync(options, cancellationToken: ct);

        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            StripePaymentIntentId = intent.Id,
            Amount = booking.TotalAmount,
            Currency = request.Currency,
            Status = "pending",
            PlatformFee = booking.PlatformFee,
            Metadata = new Dictionary<string, object>
            {
                ["booking_ref"] = booking.BookingRef
            },
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);

        return new PaymentIntentResult(
            payment.Id,
            intent.ClientSecret,
            intent.Id,
            booking.TotalAmount,
            request.Currency);
    }

    public async Task<StripeWebhookResult> HandleWebhookAsync(
        string payload, string stripeSignature, CancellationToken ct = default)
    {
        var webhookSecret = config["Stripe:WebhookSecret"]!;
        Event stripeEvent;
        try
        {
            stripeEvent = EventUtility.ConstructEvent(payload, stripeSignature, webhookSecret);
        }
        catch (StripeException)
        {
            return new StripeWebhookResult(false, "invalid_signature");
        }

        if (stripeEvent.Type == EventTypes.PaymentIntentSucceeded)
        {
            var intent = (PaymentIntent)stripeEvent.Data.Object;
            if (!intent.Metadata.TryGetValue("booking_id", out var bookingIdStr)
                || !Guid.TryParse(bookingIdStr, out var bookingId))
                return new StripeWebhookResult(false, stripeEvent.Type);

            var payment = await db.Payments
                .FirstOrDefaultAsync(p => p.StripePaymentIntentId == intent.Id, ct);

            if (payment is not null)
            {
                payment.Status = "succeeded";
                payment.StripeFee = payment.StripeFee; // preserved if already set by prior event
                payment.NetAmount = payment.Amount - payment.PlatformFee - (payment.StripeFee ?? 0m);
                payment.UpdatedAt = DateTime.UtcNow;
            }

            var booking = await bookingDb.Bookings
                .FirstOrDefaultAsync(b => b.Id == bookingId, ct);

            if (booking is not null)
            {
                booking.Status = "active";
                booking.UpdatedAt = DateTime.UtcNow;
                await bookingDb.SaveChangesAsync(ct);
            }

            if (payment is not null && booking is not null)
            {
                var depositReleaseDaysStr = config["Payments:DepositReleaseDays"];
                var depositReleaseDays = int.TryParse(depositReleaseDaysStr, out var d) ? d : 7;
                var rentalEnd = booking.RentalEnd.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

                var payout = new DomainPayout
                {
                    Id = Guid.NewGuid(),
                    BookingId = bookingId,
                    SupplierId = booking.SupplierId,
                    GrossAmount = payment.Amount,
                    PlatformFee = payment.PlatformFee,
                    StripeFee = 0m,
                    NetAmount = payment.Amount - payment.PlatformFee,
                    Status = "pending",
                    ScheduledFor = rentalEnd.AddDays(depositReleaseDays),
                    CreatedAt = DateTime.UtcNow
                };

                db.Payouts.Add(payout);
            }

            await db.SaveChangesAsync(ct);
        }
        else if (stripeEvent.Type == EventTypes.PaymentIntentPaymentFailed)
        {
            var intent = (PaymentIntent)stripeEvent.Data.Object;

            var payment = await db.Payments
                .FirstOrDefaultAsync(p => p.StripePaymentIntentId == intent.Id, ct);

            if (payment is not null)
            {
                payment.Status = "failed";
                payment.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
            }
        }

        return new StripeWebhookResult(true, stripeEvent.Type);
    }

    public async Task<PromotionResult> ValidatePromotionAsync(
        ValidatePromotionRequest request, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var promo = await db.Promotions
            .FirstOrDefaultAsync(p => p.Code.ToLower() == request.Code.ToLower(), ct);

        if (promo is null)
            return new PromotionResult(false, null, null, null, "Promotion code not found.");

        if (!promo.IsActive)
            return new PromotionResult(false, promo.Code, null, null, "Promotion is not active.");

        if (promo.ValidFrom > now)
            return new PromotionResult(false, promo.Code, null, null, "Promotion is not yet valid.");

        if (promo.ValidUntil.HasValue && promo.ValidUntil.Value < now)
            return new PromotionResult(false, promo.Code, null, null, "Promotion has expired.");

        if (promo.MaxUses.HasValue && promo.UsedCount >= promo.MaxUses.Value)
            return new PromotionResult(false, promo.Code, null, null, "Promotion has reached its usage limit.");

        if (promo.MinOrderAmount.HasValue && request.OrderAmount < promo.MinOrderAmount.Value)
            return new PromotionResult(false, promo.Code, null, null,
                $"Order amount does not meet the minimum of {promo.MinOrderAmount.Value:F2}.");

        return new PromotionResult(true, promo.Code, promo.DiscountType, promo.DiscountValue, null);
    }

    public async Task<DamageClaimDto> CreateDamageClaimAsync(
        CreateDamageClaimRequest request, CancellationToken ct = default)
    {
        var claim = new DamageClaim
        {
            Id = Guid.NewGuid(),
            BookingId = request.BookingId,
            SupplierId = request.SupplierId,
            Description = request.Description,
            ClaimedAmount = request.ClaimedAmount,
            Status = "pending",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        foreach (var url in request.EvidenceUrls)
        {
            claim.Evidence.Add(new DamageClaimEvidence
            {
                Id = Guid.NewGuid(),
                DamageClaimId = claim.Id,
                Url = url,
                UploadedAt = DateTime.UtcNow
            });
        }

        db.DamageClaims.Add(claim);
        await db.SaveChangesAsync(ct);

        return new DamageClaimDto(
            claim.Id,
            claim.BookingId,
            claim.Description,
            claim.ClaimedAmount,
            claim.ApprovedAmount,
            claim.Status,
            claim.Evidence.Select(e => e.Url).ToList(),
            claim.CreatedAt);
    }

    public async Task<PayoutDto?> GetPayoutAsync(Guid bookingId, CancellationToken ct = default)
    {
        var payout = await db.Payouts
            .FirstOrDefaultAsync(p => p.BookingId == bookingId, ct);

        if (payout is null) return null;

        return new PayoutDto(
            payout.Id,
            payout.BookingId,
            payout.GrossAmount,
            payout.PlatformFee,
            payout.NetAmount,
            payout.Status,
            payout.PaidAt);
    }
}
