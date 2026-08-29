namespace GearNear.Catalog.Domain;

public class City
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string CountryCode { get; set; } = "";
    public string Timezone { get; set; } = "";
    public bool IsServiceable { get; set; }
    public decimal Lat { get; set; }
    public decimal Lng { get; set; }
    public DateTime CreatedAt { get; set; }
    public ICollection<Item> Items { get; set; } = [];
}
