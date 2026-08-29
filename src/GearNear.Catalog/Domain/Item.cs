namespace GearNear.Catalog.Domain;

public class Item
{
    public Guid Id { get; set; }
    public Guid SupplierId { get; set; }
    public Guid CityId { get; set; }
    public Guid CategoryId { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string? Specs { get; set; }
    /// <summary>Units the supplier holds. Availability compares blocked units per date against this.</summary>
    public int Quantity { get; set; } = 1;

    public decimal DailyRate { get; set; }
    public decimal DepositAmount { get; set; }
    public short BufferDays { get; set; }
    public string BookingType { get; set; } = "";
    public decimal? AvgRating { get; set; }
    public int ReviewCount { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
    public City City { get; set; } = null!;
    public Category Category { get; set; } = null!;
    public ICollection<ItemPhoto> Photos { get; set; } = [];
    public ICollection<ItemAvailabilityBlock> AvailabilityBlocks { get; set; } = [];
}
