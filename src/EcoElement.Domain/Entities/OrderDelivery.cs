namespace EcoElement.Domain.Entities;

/// <summary>A delivery selection and its durable submission state. Only new CDEK checkouts create this row.</summary>
public sealed class OrderDelivery
{
    public string Provider { get; set; } = "cdek";
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int TariffCode { get; set; }
    public int DeliveryMode { get; set; }
    public int CityCode { get; set; }
    public string? PointCode { get; set; }
    public string? RecipientName { get; set; }
    public string Address { get; set; } = "";
    public string ShipmentPoint { get; set; } = "";
    public int WeightGrams { get; set; }
    public int LengthCm { get; set; }
    public int WidthCm { get; set; }
    public int HeightCm { get; set; }
    public decimal Cost { get; set; }
    public string Status { get; set; } = DeliverySubmissionStatus.AwaitingPayment;
    public string? RequestJson { get; set; }
    public string? Uuid { get; set; }
    public string? TrackingNumber { get; set; }
    public string? LastError { get; set; }
    public int Attempts { get; set; }
    public DateTime? NextAttemptAt { get; set; }
    public DateTime? LeaseUntil { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public static class DeliverySubmissionStatus
{
    public const string AwaitingPayment = "awaiting_payment";
    public const string Submitting = "submitting";
    public const string Accepted = "accepted";
    public const string Created = "created";
    public const string NeedsAttention = "needs_attention";
}
