using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public sealed record ProductDto(
    int Id,
    string Name,
    string Slug,
    string? ShortDescription,
    string Description,
    ProductCategory Category,
    string? ActionDescription,
    string? Indications,
    string? Ingredients,
    string? UsageInstructions,
    List<string> ImageUrls,
    decimal? Price,
    bool IsAvailable,
    decimal? DiscountPrice = null,
    decimal? PackagePrice = null,
    string? CertificateImageUrl = null,
    string? ActionTitle = null,
    string? IndicationsTitle = null,
    string? IngredientsTitle = null,
    string? UsageTitle = null);

public sealed record ProductListDto(
    int Id,
    string Name,
    string Slug,
    string? ShortDescription,
    ProductCategory Category,
    List<string> ImageUrls,
    decimal? Price,
    bool IsAvailable,
    decimal? DiscountPrice = null,
    decimal? PackagePrice = null);
