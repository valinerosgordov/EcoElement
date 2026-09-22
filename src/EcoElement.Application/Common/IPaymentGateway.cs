using EcoElement.Domain.Enums;

namespace EcoElement.Application.Common;

/// <summary>Line of a fiscal receipt (54-ФЗ) attached to a gateway payment.</summary>
public sealed record GatewayReceiptLine(
    string Description,
    int Quantity,
    decimal UnitAmount,
    string PaymentSubject);

public static class GatewayPaymentSubjects
{
    public const string Commodity = "commodity";
    public const string Service = "service";
}

public sealed record GatewayPaymentRequest(
    int OrderId,
    decimal Amount,
    string Description,
    string? CustomerEmail = null,
    string? CustomerPhone = null,
    IReadOnlyList<GatewayReceiptLine>? ReceiptLines = null,
    string IdempotenceKey = "");

public sealed record GatewayPayment
{
    public required string Id { get; init; }
    public PaymentStatus Status { get; init; }
    public decimal Amount { get; init; }
    public string? ConfirmationUrl { get; init; }
    public int? MetadataOrderId { get; init; }
}

/// <summary>
/// Port for the external payment provider. The YooKassa adapter lives in
/// Infrastructure; Application and tests depend only on this abstraction.
/// </summary>
public interface IPaymentGateway
{
    /// <summary>False when credentials or the public site URL are not configured — online payments are off.</summary>
    bool IsEnabled { get; }

    Task<Result<GatewayPayment>> CreatePaymentAsync(GatewayPaymentRequest request, CancellationToken ct = default);

    Task<Result<GatewayPayment>> GetPaymentAsync(string gatewayPaymentId, CancellationToken ct = default);
}
