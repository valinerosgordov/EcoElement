using System.Text.Json;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class PaymentEndpoints
{
    private static readonly JsonSerializerOptions WebJson = new(JsonSerializerDefaults.Web);

    public static void MapPaymentEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/payments").WithTags("Payments");

        // The customer just placed an order (guest or logged in) and chose online payment.
        // Anonymous by design: the fresh order id is the capability, and guests check out too.
        group.MapPost("/orders/{orderId:int}", async (int orderId, PaymentService paymentService, CancellationToken ct) =>
        {
            var result = await paymentService.InitiateAsync(orderId, ct);
            return result.Match(
                initiation => Results.Ok(initiation),
                error => Results.BadRequest(new { error }));
        }).RequireRateLimiting("public-write");

        // Return-page polling: after the gateway redirects back, the SPA asks the backend to
        // re-check the payment with YooKassa (webhooks may lag or be unreachable on plain HTTP).
        group.MapGet("/orders/{orderId:int}/status", async (int orderId, PaymentService paymentService, CancellationToken ct) =>
        {
            var result = await paymentService.GetOrderStatusAsync(orderId, ct);
            return result.Match(
                status => Results.Ok(status),
                error => Results.BadRequest(new { error }));
        });

        // YooKassa webhook (notification URL configured in the merchant profile).
        // Only the payment id is taken from the body; the payment state is re-fetched from
        // the YooKassa API before anything is applied, so a forged body changes nothing.
        group.MapPost("/notifications", async (HttpContext http) => await HandleNotificationAsync(http));
    }

    /// <summary>
    /// Parses a YooKassa notification and applies it. Shared by the canonical
    /// /api/payments/notifications endpoint and the /?yookassa=callback alias.
    /// </summary>
    public static async Task<IResult> HandleNotificationAsync(HttpContext http)
    {
        NotificationPayload? notification;
        try
        {
            notification = await JsonSerializer.DeserializeAsync<NotificationPayload>(
                http.Request.Body, WebJson, http.RequestAborted);
        }
        catch (JsonException)
        {
            return Results.BadRequest();
        }

        if (string.IsNullOrWhiteSpace(notification?.Object?.Id))
            return Results.BadRequest();

        var paymentService = http.RequestServices.GetRequiredService<PaymentService>();
        await paymentService.HandleNotificationAsync(notification.Object.Id, http.RequestAborted);

        // Always 200 for a well-formed notification — YooKassa retries non-200 responses.
        return Results.Ok();
    }

    private sealed record NotificationPayload(string? Event, NotificationObject? Object);

    private sealed record NotificationObject(string? Id);
}
