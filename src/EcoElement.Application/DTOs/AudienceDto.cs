namespace EcoElement.Application.DTOs;

/// <summary>One product shown on an audience card.</summary>
public sealed record AudienceProductDto(int Id, string Name, string Slug);

/// <summary>An audience card with the products the admin attached to it.</summary>
public sealed record AudienceCardDto(string AudienceKey, IReadOnlyList<AudienceProductDto> Products);

/// <summary>Admin payload: the full product list for one card, in display order.</summary>
public sealed record UpdateAudienceProductsDto(IReadOnlyList<int> ProductIds);
