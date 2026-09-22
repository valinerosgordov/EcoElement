using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public sealed record PaymentInitiationDto
{
    public int OrderId { get; init; }
    public required string GatewayPaymentId { get; init; }
    public required string ConfirmationUrl { get; init; }
}

public sealed record OrderPaymentStatusDto
{
    public int OrderId { get; init; }
    /// <summary>none | pending | waiting_for_capture | succeeded | canceled.</summary>
    public required string PaymentStatus { get; init; }
    public required string OrderStatus { get; init; }
    public decimal Amount { get; init; }
    /// <summary>Present while the payment is not terminal — lets the return page offer a retry.</summary>
    public string? ConfirmationUrl { get; init; }
}

public static class PaymentStatusNames
{
    public static string ToApiName(PaymentStatus status) => status switch
    {
        PaymentStatus.Pending => "pending",
        PaymentStatus.WaitingForCapture => "waiting_for_capture",
        PaymentStatus.Succeeded => "succeeded",
        PaymentStatus.Canceled => "canceled",
        _ => "unknown",
    };
}
