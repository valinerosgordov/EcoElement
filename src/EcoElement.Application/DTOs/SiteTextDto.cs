namespace EcoElement.Application.DTOs;

public sealed record SiteTextDto
{
    public required string Key { get; init; }
    public required string Value { get; init; }
    public string? Description { get; init; }
}

public sealed record UpdateSiteTextDto
{
    public required string Value { get; init; }
}
