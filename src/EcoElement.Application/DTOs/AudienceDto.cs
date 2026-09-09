namespace EcoElement.Application.DTOs;

/// <summary>
/// An audience card with the products the admin attached to it. Carries the full
/// list DTO so the home page can render the same product card as the catalogue
/// without a second round-trip.
/// </summary>
public sealed record AudienceCardDto(string AudienceKey, IReadOnlyList<ProductListDto> Products);

/// <summary>Admin payload: the full product list for one card, in display order.</summary>
public sealed record UpdateAudienceProductsDto(IReadOnlyList<int> ProductIds);
