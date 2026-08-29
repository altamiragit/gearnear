namespace GearNear.Logistics.Domain;

// Read-only view of identity.driver_profiles, used to resolve the current
// driver (profile id + owning supplier) from a JWT user id. Writes to driver
// profiles happen in the Identity module — this module only reads.
public class DriverProfile
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid SupplierId { get; set; }
    public bool IsActive { get; set; }
}
