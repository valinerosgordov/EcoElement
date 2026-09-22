using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public sealed record OrderDto
{
    public int Id { get; init; }
    /// <summary>Issued only in the create response; never included in order listings.</summary>
    public string? PaymentAccessToken { get; init; }
    public required string Status { get; init; }
    public decimal TotalAmount { get; init; }
    public decimal DeliveryCost { get; init; }
    public string? ShippingAddress { get; init; }
    public string? Phone { get; init; }
    public string? Comment { get; init; }
    public DateTime CreatedAt { get; init; }
    public required List<OrderItemDto> Items { get; init; }
}

public sealed record OrderItemDto
{
    public int ProductId { get; init; }
    public required string ProductName { get; init; }
    public string? ProductSlug { get; init; }
    public string? ProductImage { get; init; }
    public int Quantity { get; init; }
    public decimal UnitPrice { get; init; }
}

public sealed record CreateOrderDto
{
    public required string ShippingAddress { get; init; }
    public required string Phone { get; init; }
    public string? Comment { get; init; }
    public decimal BonusToSpend { get; init; }
    public decimal DeliveryCost { get; init; }
    /// <summary>"online" maps to the YooKassa flow; anything else (or absent) keeps the legacy manager flow.</summary>
    public string? PaymentMethod { get; init; }
    public bool AgreePersonalData { get; init; }
    public bool AgreeOffer { get; init; }
    public required List<CreateOrderItemDto> Items { get; init; }
}

public sealed record CreateGuestOrderDto
{
    public required string Name { get; init; }
    public required string Phone { get; init; }
    public string? Email { get; init; }
    public required string ShippingAddress { get; init; }
    public string? Comment { get; init; }
    public decimal DeliveryCost { get; init; }
    /// <summary>"online" maps to the YooKassa flow; anything else (or absent) keeps the legacy manager flow.</summary>
    public string? PaymentMethod { get; init; }
    public bool AgreePersonalData { get; init; }
    public bool AgreeOffer { get; init; }
    public required List<CreateOrderItemDto> Items { get; init; }
}

public sealed record CreateOrderItemDto
{
    public int ProductId { get; init; }
    public int Quantity { get; init; }
}

public sealed record UpdateOrderStatusDto
{
    public required OrderStatus Status { get; init; }
}

public sealed record AdminOrderDto
{
    public int Id { get; init; }
    public required string Status { get; init; }
    public decimal TotalAmount { get; init; }
    public string? ShippingAddress { get; init; }
    public string? Phone { get; init; }
    public string? Comment { get; init; }
    public DateTime CreatedAt { get; init; }
    public required string CustomerName { get; init; }
    public required string CustomerEmail { get; init; }
    /// <summary>Online payment state (null when the order has no payment row — manager flow).</summary>
    public string? PaymentStatus { get; init; }
    public required List<OrderItemDto> Items { get; init; }
}

public sealed record DashboardDto
{
    public int TotalOrders { get; init; }
    public int PendingOrders { get; init; }
    public decimal TotalRevenue { get; init; }
    public int TotalProducts { get; init; }
    public int TotalUsers { get; init; }
    public required List<AdminOrderDto> RecentOrders { get; init; }
}
