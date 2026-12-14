using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Entities;

public sealed class Order
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Online;
    public string? PaymentAccessTokenHash { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PackagingCost { get; set; }
    public decimal DeliveryCost { get; set; }
    public string? ShippingAddress { get; set; }
    public string? Phone { get; set; }
    public string? Comment { get; set; }
    public string? InformationSource { get; set; }
    public string? PromoCode { get; set; }
    public decimal DiscountAmount { get; set; }
    public string? GuestName { get; set; }
    public string? GuestEmail { get; set; }
    public decimal BonusUsed { get; set; }
    public decimal BonusEarned { get; set; }
    public bool AgreePersonalData { get; set; }
    public bool AgreeOffer { get; set; }
    public DateTime? ConsentGivenAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ICollection<OrderItem> Items { get; set; } = [];
    public OrderDelivery? Delivery { get; set; }
}
