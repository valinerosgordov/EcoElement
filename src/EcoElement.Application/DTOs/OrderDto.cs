using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public sealed record OrderDto
{
    public OrderDeliveryDto? Delivery { get; init; }
    public int Id { get; init; }
    /// <summary>Issued only in the create response; never included in order listings.</summary>
    public string? PaymentAccessToken { get; init; }
    public required string Status { get; init; }
    public decimal TotalAmount { get; init; }
    public decimal PackagingCost { get; init; }
    public decimal DeliveryCost { get; init; }
    public string? ShippingAddress { get; init; }
    public string? Phone { get; init; }
    public string? Comment { get; init; }
    public string? InformationSource { get; init; }
    public string? PromoCode { get; init; }
    public decimal DiscountAmount { get; init; }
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
    public string? Email { get; init; }
    public decimal? ExpectedTotalAmount { get; init; }
    public string? RecipientName { get; init; }
    public string? DeliveryProvider { get; init; }
    public CdekSelectionDto? Cdek { get; init; }
    public YandexSelectionDto? Yandex { get; init; }
    public required string ShippingAddress { get; init; }
    public required string Phone { get; init; }
    public string? Comment { get; init; }
    public decimal BonusToSpend { get; init; }
    public decimal DeliveryCost { get; init; }
    /// <summary>Payment method is kept for API compatibility; new orders always use the YooKassa online flow.</summary>
    public string? PaymentMethod { get; init; }
    public string? InformationSource { get; init; }
    public string? PromoCode { get; init; }
    public bool AgreePersonalData { get; init; }
    public bool AgreeOffer { get; init; }
    public required List<CreateOrderItemDto> Items { get; init; }
}

public sealed record CreateGuestOrderDto
{
    public decimal? ExpectedTotalAmount { get; init; }
    public string? DeliveryProvider { get; init; }
    public CdekSelectionDto? Cdek { get; init; }
    public YandexSelectionDto? Yandex { get; init; }
    public required string Name { get; init; }
    public required string Phone { get; init; }
    public string? Email { get; init; }
    public required string ShippingAddress { get; init; }
    public string? Comment { get; init; }
    public string? InformationSource { get; init; }
    public string? PromoCode { get; init; }
    public decimal DeliveryCost { get; init; }
    /// <summary>Payment method is kept for API compatibility; new orders always use the YooKassa online flow.</summary>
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
    public OrderDeliveryDto? Delivery { get; init; }
    public int Id { get; init; }
    public required string Status { get; init; }
    public decimal TotalAmount { get; init; }
    public decimal PackagingCost { get; init; }
    public decimal DeliveryCost { get; init; }
    public decimal DiscountAmount { get; init; }
    public decimal BonusUsed { get; init; }
    public decimal BonusEarned { get; init; }
    public required string PaymentMethod { get; init; }
    public string? ShippingAddress { get; init; }
    public string? Phone { get; init; }
    public string? Comment { get; init; }
    public string? InformationSource { get; init; }
    public string? PromoCode { get; init; }
    public DateTime CreatedAt { get; init; }
    public required string CustomerName { get; init; }
    public required string CustomerEmail { get; init; }
    /// <summary>Online payment state (null until a payment row is created).</summary>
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
