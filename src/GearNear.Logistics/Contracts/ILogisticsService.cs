namespace GearNear.Logistics.Contracts;

public interface ILogisticsService
{
    Task<DeliveryDto> CreateDeliveryAsync(Guid bookingId, string deliveryType, DateTime scheduledAt, string addressSnapshot, CancellationToken ct = default);
    Task<DeliveryDto> UpdateDeliveryStatusAsync(UpdateDeliveryStatusRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<DeliveryDto>> GetBookingDeliveriesAsync(Guid bookingId, CancellationToken ct = default);
    Task RecordDriverLocationAsync(RecordLocationRequest request, CancellationToken ct = default);
    Task<DriverLocationDto?> GetLatestDriverLocationAsync(Guid driverId, CancellationToken ct = default);
    Task<IReadOnlyList<SlotTemplateDto>> GetSupplierSlotsAsync(Guid supplierId, CancellationToken ct = default);

    // Driver portal
    Task<Guid?> ResolveDriverProfileIdAsync(Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<DriverDeliveryDto>> GetDriverDeliveriesAsync(Guid driverId, string? status, CancellationToken ct = default);
    Task<DriverDeliveryDto?> GetDriverDeliveryByIdAsync(Guid driverId, Guid deliveryId, CancellationToken ct = default);
    Task<DriverStatsDto> GetDriverStatsAsync(Guid driverId, CancellationToken ct = default);
    Task<DeliveryDto> AdvanceDeliveryAsync(Guid driverId, Guid deliveryId, string action, string? notes, string? proofPhotoUrl, string? failureReason, CancellationToken ct = default);
}
