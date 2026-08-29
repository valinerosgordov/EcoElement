namespace EcoElement.Domain.Entities;

/// <summary>
/// Links a product to one of the fixed "Подходит каждому" audience cards on the
/// home page. The cards themselves (icon, label, layout) are a design element and
/// live in the SPA; only which products they point at is editable content.
/// </summary>
public sealed class AudienceProduct
{
    public int Id { get; set; }

    /// <summary>Stable key of the audience card, e.g. "families" — see AudienceKeys.</summary>
    public required string AudienceKey { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    /// <summary>Order within the card; the admin panel writes the list position.</summary>
    public int SortOrder { get; set; }
}
