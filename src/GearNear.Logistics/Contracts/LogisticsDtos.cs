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
    Guid Id, Guid SupplierId, string Label, short DayOffset, string OffsetReference,
    TimeOnly SlotStart, TimeOnly SlotEnd, int MaxBookings, bool IsActive);

// Slot templates are recurring delivery windows applied relative to a booking,
// not calendar dates — DayOffset counts from OffsetReference.
public record SaveSlotTemplateRequest(
    string Label,
    TimeOnly SlotStart,
    TimeOnly SlotEnd,
    short DayOffset = 0,
    string OffsetReference = "booking_start",
    int MaxBookings = 5,
    bool IsActive = true);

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
