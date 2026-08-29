namespace GearNear.Reviews.Domain;

public class Review
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid ReviewerId { get; set; }
    public string RevieweeType { get; set; } = null!;
    public Guid RevieweeId { get; set; }
    public short RatingOverall { get; set; }
    public short? RatingDescription { get; set; }
    public short? RatingCondition { get; set; }
    public short? RatingDelivery { get; set; }
    public short? RatingCommunication { get; set; }
    public string? Body { get; set; }
    public string? SupplierResponse { get; set; }
    public DateTime? SupplierRespondedAt { get; set; }
    public bool IsVisible { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}
