namespace GearNear.Identity.Domain;

/// <summary>
/// A supplier's account record. Items, bookings and payouts all key off
/// <see cref="Id"/> (the profile PK), never <see cref="UserId"/>.
/// Only the columns registration must populate are mapped; the rest carry
/// database defaults (currency_code, verification_level, service_radius_km,
/// cancellation_policy_version).
/// </summary>
public class SupplierProfile
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string BusinessName { get; set; } = default!;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
