namespace EcoElement.Domain;

/// <summary>
/// The six "Подходит каждому" cards on the home page. The set is fixed — the grid
/// is drawn for exactly six — so the keys live here and only the products attached
/// to them are editable. Keys must match the SPA's AudienceSection.
/// </summary>
public static class AudienceKeys
{
    public const string Families = "families";
    public const string Athletes = "athletes";
    public const string Seniors = "seniors";
    public const string Business = "business";
    public const string Travelers = "travelers";
    public const string Women45 = "women45";

    /// <summary>Order matches the layout, so the admin panel lists the cards as they appear.</summary>
    public static readonly IReadOnlyList<string> All =
        [Families, Athletes, Seniors, Business, Travelers, Women45];

    public static bool IsKnown(string? key) =>
        key is not null && All.Contains(key, StringComparer.Ordinal);
}
