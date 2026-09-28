namespace EcoElement.Application.DTOs;

public sealed record PromoCodeDto(
    int Id,
    string Code,
    string? Description,
    decimal? DiscountPercent,
    decimal? DiscountAmount,
    decimal MinimumOrderAmount,
    DateTime? StartsAt,
    DateTime? EndsAt,
    bool IsActive,
    int? UsageLimit,
    int UsedCount);

public sealed record CreatePromoCodeDto
{
    public required string Code { get; init; }
    public string? Description { get; init; }
    public decimal? DiscountPercent { get; init; }
    public decimal? DiscountAmount { get; init; }
    public decimal MinimumOrderAmount { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
    public bool IsActive { get; init; } = true;
    public int? UsageLimit { get; init; }
}

public sealed record UpdatePromoCodeDto
{
    public required string Code { get; init; }
    public string? Description { get; init; }
    public decimal? DiscountPercent { get; init; }
    public decimal? DiscountAmount { get; init; }
    public decimal MinimumOrderAmount { get; init; }
    public DateTime? StartsAt { get; init; }
    public DateTime? EndsAt { get; init; }
    public bool IsActive { get; init; }
    public int? UsageLimit { get; init; }
}

public sealed record PromoCodeQuoteDto(string Code, decimal DiscountAmount, decimal Subtotal, decimal Total);
