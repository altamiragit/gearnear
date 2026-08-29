namespace GearNear.Reviews.Contracts;

public record CreateReviewRequest(
    Guid BookingId,
    Guid ReviewerId,
    string RevieweeType,
    Guid RevieweeId,
    short RatingOverall,
    short? RatingDescription,
    short? RatingCondition,
    short? RatingDelivery,
    short? RatingCommunication,
    string? Body);

public record AddSupplierResponseRequest(Guid ReviewId, string Response);

public record ReviewDto(
    Guid Id,
    Guid BookingId,
    Guid ReviewerId,
    string RevieweeType,
    Guid RevieweeId,
    short RatingOverall,
    short? RatingDescription,
    short? RatingCondition,
    short? RatingDelivery,
    short? RatingCommunication,
    string? Body,
    string? SupplierResponse,
    DateTime? SupplierRespondedAt,
    bool IsVisible,
    DateTime CreatedAt);
