namespace EcoElement.Domain.Entities;

/// <summary>One selectable answer for the checkout question «Источник получения информации».</summary>
public sealed class InformationSource
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}
