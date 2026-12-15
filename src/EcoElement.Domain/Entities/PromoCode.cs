namespace EcoElement.Domain.Entities;

/// <summary>A discount code managed by an administrator and applied at checkout.</summary>
public sealed class PromoCode
{
    public int Id { get; set; }
    public required string Code { get; set; }
    public string? Description { get; set; }
    public decimal? DiscountPercent { get; set; }
    public decimal? DiscountAmount { get; set; }
    public decimal MinimumOrderAmount { get; set; }
    public DateTime? StartsAt { get; set; }
    public DateTime? EndsAt { get; set; }
    public bool IsActive { get; set; } = true;
    public bool AppliesToPromotionalProducts { get; set; }
    public int? UsageLimit { get; set; }
    public int UsedCount { get; set; }
}
