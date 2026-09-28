namespace EcoElement.Application.DTOs;

public sealed record InformationSourceDto(int Id, string Name, int SortOrder, bool IsActive);

public sealed record CreateInformationSourceDto
{
    public required string Name { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
}

public sealed record UpdateInformationSourceDto
{
    public required string Name { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; }
}
