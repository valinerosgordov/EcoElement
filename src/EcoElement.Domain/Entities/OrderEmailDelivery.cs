namespace EcoElement.Domain.Entities;

/// <summary>Durable SMTP outbox. A delivery is unique per order, event and recipient.</summary>
public sealed class OrderEmailDelivery
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string EventType { get; set; } = "Created";
    public string Recipient { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Body { get; set; } = "";
    public string Status { get; set; } = "Pending";
    public int Attempts { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SentAt { get; set; }
    public DateTime? NextAttemptAt { get; set; }
    public DateTime? LeaseUntil { get; set; }
    public string? LeaseToken { get; set; }
    public string? LastError { get; set; }
}
