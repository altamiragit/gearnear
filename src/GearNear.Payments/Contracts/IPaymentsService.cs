using GearNear.Shared.Common;

namespace GearNear.Payments.Contracts;

public interface IPaymentsService
{
    Task<PaymentIntentResult> CreatePaymentIntentAsync(CreatePaymentIntentRequest request, CancellationToken ct = default);
    Task<StripeWebhookResult> HandleWebhookAsync(string payload, string stripeSignature, CancellationToken ct = default);
    Task<PromotionResult> ValidatePromotionAsync(ValidatePromotionRequest request, CancellationToken ct = default);
    Task<DamageClaimDto> CreateDamageClaimAsync(CreateDamageClaimRequest request, CancellationToken ct = default);
    Task<PayoutDto?> GetPayoutAsync(Guid bookingId, CancellationToken ct = default);

    /// <summary>Payout history for a supplier. supplierId is the supplier_profiles PK, not a user id.</summary>
    Task<PagedResult<PayoutDto>> GetSupplierPayoutsAsync(Guid supplierId, int page, int pageSize, CancellationToken ct = default);

    Task<SupplierEarningsDto> GetSupplierEarningsAsync(Guid supplierId, CancellationToken ct = default);
}
