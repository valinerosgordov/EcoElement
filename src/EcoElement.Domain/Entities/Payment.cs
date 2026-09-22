using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Entities;

public sealed class Payment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    /// <summary>Gateway-side payment identifier (YooKassa "payment_id").</summary>
    public string GatewayPaymentId { get; set; } = "";
    public string? IdempotenceKey { get; set; }
    /// <summary>Frozen request for safe retries after a timeout, persisted before contacting the gateway.</summary>
    public string? RequestJson { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public decimal Amount { get; set; }
    /// <summary>Redirect URL the customer was sent to; reused when re-initiating an open payment.</summary>
    public string? ConfirmationUrl { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
