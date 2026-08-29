namespace GearNear.Logistics.Domain;

// Maps logistics.driver_locations (see db/migrations/007_logistics.sql).
// The PostGIS `position` geography column is populated by a BEFORE INSERT/UPDATE
// trigger (migration 013/014), so it is intentionally NOT mapped here.
public class DriverLocation
{
    public Guid DriverId { get; set; }
    public decimal Lat { get; set; }
    public decimal Lng { get; set; }
    public DateTime RecordedAt { get; set; }
}
