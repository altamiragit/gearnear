namespace GearNear.Payments.Contracts;

// Request to create a PaymentIntent for a booking
public record CreatePaymentIntentRequest(Guid BookingId, string Currency = "usd");

// Response with the Stripe client_secret for frontend Stripe.js
public record PaymentIntentResult(
    Guid PaymentId,
    string ClientSecret,
    string StripePaymentIntentId,
    decimal Amount,
    string Currency);

// Webhook payload (from Stripe) — we parse the raw event
public record StripeWebhookResult(bool Handled, string EventType);

// Promotion validation
public record ValidatePromotionRequest(string Code, decimal OrderAmount);
public record PromotionResult(bool IsValid, string? Code, string? DiscountType, decimal? DiscountValue, string? ErrorMessage);

// Damage claim
public record CreateDamageClaimRequest(Guid BookingId, Guid SupplierId, string Description, decimal ClaimedAmount, List<string> EvidenceUrls);
public record DamageClaimDto(Guid Id, Guid BookingId, string Description, decimal ClaimedAmount, decimal? ApprovedAmount, string Status, List<string> EvidenceUrls, DateTime CreatedAt);

// Payout
public record PayoutDto(Guid Id, Guid BookingId, decimal GrossAmount, decimal PlatformFee, decimal NetAmount, string Status, DateTime? PaidAt, DateTime? ScheduledFor = null);

// Earnings summary for the supplier payouts page. Paid is money already sent;
// Pending is everything still owed, at whatever stage.
public record SupplierEarningsDto(
    decimal PaidTotal,
    decimal PendingTotal,
    decimal PlatformFeeTotal,
    int PayoutCount);
