using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Entities;

public sealed class BonusTransaction
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public decimal Amount { get; set; }
    public BonusTransactionType Type { get; set; }
    public int? OrderId { get; set; }
    public Order? Order { get; set; }
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
