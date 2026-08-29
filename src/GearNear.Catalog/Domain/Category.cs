namespace GearNear.Catalog.Domain;

public class Category
{
    public Guid Id { get; set; }
    public Guid? ParentId { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public short DisplayOrder { get; set; }
    public decimal DepositMinimum { get; set; }
    public decimal? RequiresIdVerifyAbove { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public Category? Parent { get; set; }
    public ICollection<Category> Children { get; set; } = [];
    public ICollection<Item> Items { get; set; } = [];
}
