using GearNear.Payments.Contracts;
using GearNear.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GearNear.Api.Controllers;

[ApiController]
[Route("api/v1/payments")]
public class PaymentsController(IPaymentsService payments) : ControllerBase
{
    [HttpPost("intent")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<PaymentIntentResult>>> CreateIntent(
        [FromBody] CreatePaymentIntentRequest request, CancellationToken ct)
    {
        var result = await payments.CreatePaymentIntentAsync(request, ct);
        return Ok(ApiResponse<PaymentIntentResult>.Ok(result));
    }

    // Stripe webhook — NO [Authorize], verified by signature
    [HttpPost("webhook")]
    public async Task<IActionResult> Webhook(CancellationToken ct)
    {
        var payload = await new StreamReader(Request.Body).ReadToEndAsync(ct);
        var sig = Request.Headers["Stripe-Signature"].FirstOrDefault() ?? "";
        var result = await payments.HandleWebhookAsync(payload, sig, ct);
        return result.Handled ? Ok() : BadRequest();
    }

    [HttpPost("promotions/validate")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<PromotionResult>>> ValidatePromotion(
        [FromBody] ValidatePromotionRequest request, CancellationToken ct)
    {
        var result = await payments.ValidatePromotionAsync(request, ct);
        return Ok(ApiResponse<PromotionResult>.Ok(result));
    }

    [HttpPost("damage-claims")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<DamageClaimDto>>> CreateDamageClaim(
        [FromBody] CreateDamageClaimRequest request, CancellationToken ct)
    {
        var claim = await payments.CreateDamageClaimAsync(request, ct);
        return CreatedAtAction(nameof(CreateDamageClaim), ApiResponse<DamageClaimDto>.Ok(claim));
    }

    [HttpGet("payouts/{bookingId:guid}")]
    [Authorize]
    public async Task<ActionResult<ApiResponse<PayoutDto>>> GetPayout(Guid bookingId, CancellationToken ct)
    {
        var payout = await payments.GetPayoutAsync(bookingId, ct);
        if (payout is null) return NotFound(ApiResponse<PayoutDto>.Fail("Payout not found"));
        return Ok(ApiResponse<PayoutDto>.Ok(payout));
    }
}
