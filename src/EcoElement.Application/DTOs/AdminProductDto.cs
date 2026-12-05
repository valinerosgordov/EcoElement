using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public sealed record AdminCreateProductDto
{
    public required string Name { get; init; }
    public required string Slug { get; init; }
    public string? ShortDescription { get; init; }
    public required string Description { get; init; }
    public ProductCategory Category { get; init; }
    public string? ActionTitle { get; init; }
    public string? ActionDescription { get; init; }
    public string? IndicationsTitle { get; init; }
    public string? Indications { get; init; }
    public string? IngredientsTitle { get; init; }
    public string? Ingredients { get; init; }
    public string? UsageTitle { get; init; }
    public string? UsageInstructions { get; init; }
    public List<string>? ImageUrls { get; init; }
    public decimal? Price { get; init; }
    public decimal? DiscountPrice { get; init; }
    public decimal? PackagePrice { get; init; }
    public string? CertificateImageUrl { get; init; }
    public bool IsAvailable { get; init; } = true;
    public int SortOrder { get; init; }
}

public sealed record ReorderProductsDto
{
    public required List<int> Ids { get; init; }
}
