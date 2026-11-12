using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Entities;

public sealed class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Slug { get; set; }
    public string? ShortDescription { get; set; }
    public required string Description { get; set; }
    public ProductCategory Category { get; set; }
    public string? ActionTitle { get; set; }
    public string? ActionDescription { get; set; }
    public string? IndicationsTitle { get; set; }
    public string? Indications { get; set; }
    public string? IngredientsTitle { get; set; }
    public string? Ingredients { get; set; }
    public string? UsageTitle { get; set; }
    public string? UsageInstructions { get; set; }
    public List<string> ImageUrls { get; set; } = [];
    public decimal? Price { get; set; }
    /// <summary>Price charged when set. The regular <see cref="Price"/> is then shown as the old price.</summary>
    public decimal? DiscountPrice { get; set; }
    public decimal? PackagePrice { get; set; }
    public string? CertificateImageUrl { get; set; }
    public decimal? SellingPrice => DiscountPrice is > 0 ? DiscountPrice : Price;
    public bool IsAvailable { get; set; } = true;
    public int SortOrder { get; set; }

    public ICollection<Review> Reviews { get; set; } = [];
}
