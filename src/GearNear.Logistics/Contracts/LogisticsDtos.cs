namespace GearNear.Logistics.Contracts;

public record DeliveryDto(
    Guid Id, Guid BookingId, Guid? DriverId, string Type, string Status,
    DateOnly? ScheduledDate, TimeOnly? ScheduledWindowStart, TimeOnly? ScheduledWindowEnd,
    string AddressSnapshot, string? ProofPhotoUrl, string? DriverNotes,
    string? FailureReason, DateTime? CompletedAt);

public record UpdateDeliveryStatusRequest(
    Guid DeliveryId, string NewStatus, string? Notes = null,
    string? ProofPhotoUrl = null, string? FailureReason = null);

public record RecordLocationRequest(Guid DriverId, decimal Lat, decimal Lng);

public record DriverLocationDto(Guid DriverId, decimal Lat, decimal Lng, DateTime RecordedAt);

public record SlotTemplateDto(
    Guid Id, Guid SupplierId, short DayOffset, TimeOnly SlotStart, TimeOnly SlotEnd, bool IsActive);

// -----------------------------------------------------------------------
// Driver portal read models

// A single delivery/pickup task on a driver's queue, denormalised with the
// booking reference, item title, recipient, and address for the run sheet.
public record DriverDeliveryDto(
    Guid Id,
    Guid BookingId,
    string BookingRef,
    string Type,
    string Status,
    DateOnly? ScheduledDate,
    TimeOnly? ScheduledWindowStart,
    TimeOnly? ScheduledWindowEnd,
    string ItemTitle,
    string RecipientName,
    string? AddressName,
    string? AddressLine1,
    string? AddressLine2,
    string? City,
    string? Postcode,
    decimal? Lat,
    decimal? Lng,
    string? SpecialInstructions,
    string? DriverNotes,
    string? ProofPhotoUrl,
    string? FailureReason,
    DateTime? CompletedAt);

public record DriverStatsDto(
    int AssignedToday, int InTransit, int CompletedToday, int UpcomingTotal);
