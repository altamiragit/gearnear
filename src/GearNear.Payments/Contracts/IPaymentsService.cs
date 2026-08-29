namespace GearNear.Payments.Contracts;

public interface IPaymentsService
{
    Task<PaymentIntentResult> CreatePaymentIntentAsync(CreatePaymentIntentRequest request, CancellationToken ct = default);
    Task<StripeWebhookResult> HandleWebhookAsync(string payload, string stripeSignature, CancellationToken ct = default);
    Task<PromotionResult> ValidatePromotionAsync(ValidatePromotionRequest request, CancellationToken ct = default);
    Task<DamageClaimDto> CreateDamageClaimAsync(CreateDamageClaimRequest request, CancellationToken ct = default);
    Task<PayoutDto?> GetPayoutAsync(Guid bookingId, CancellationToken ct = default);
}
