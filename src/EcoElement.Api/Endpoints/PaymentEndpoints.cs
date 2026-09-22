using System.Text.Json;
using System.Security.Claims;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class PaymentEndpoints
{
    private static readonly JsonSerializerOptions WebJson = new(JsonSerializerDefaults.Web);

    public static void MapPaymentEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/payments").WithTags("Payments");

        // Guests authenticate with a random order token issued only at checkout.
        // A sequential order number is never a capability.
        group.MapPost("/orders/{orderId:int}", async (int orderId, HttpContext http, OrderPaymentAccess access, PaymentService paymentService, CancellationToken ct) =>
        {
            if (!await CanAccessAsync(orderId, http, access, ct))
                return Results.NotFound(new { error = "Заказ не найден или недоступен. Войдите в свой аккаунт или свяжитесь с магазином." });
            http.Response.Headers.CacheControl = "no-store";
            var result = await paymentService.InitiateAsync(orderId, ct);
            return result.Match(
                initiation => Results.Ok(initiation),
                error => Results.BadRequest(new { error }));
        }).RequireRateLimiting("public-write");

        // Return-page polling: after the gateway redirects back, the SPA asks the backend to
        // re-check the payment with YooKassa (webhooks may lag or be unreachable on plain HTTP).
        group.MapGet("/orders/{orderId:int}/status", async (int orderId, HttpContext http, OrderPaymentAccess access, PaymentService paymentService, CancellationToken ct) =>
        {
            if (!await CanAccessAsync(orderId, http, access, ct))
                return Results.NotFound(new { error = "Заказ не найден или недоступен. Войдите в свой аккаунт или свяжитесь с магазином." });
            http.Response.Headers.CacheControl = "no-store";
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

    private static Task<bool> CanAccessAsync(int orderId, HttpContext http, OrderPaymentAccess access, CancellationToken ct)
    {
        int? userId = int.TryParse(http.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
        return access.CanAccessAsync(orderId, userId, http.User.IsInRole("Admin"), http.Request.Headers["X-Order-Token"], ct);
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
        var handled = await paymentService.HandleNotificationAsync(notification.Object.Id, http.RequestAborted);
        // Do not acknowledge a transient gateway failure: YooKassa must retry delivery.
        return handled ? Results.Ok() : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }

    private sealed record NotificationPayload(string? Event, NotificationObject? Object);

    private sealed record NotificationObject(string? Id);
}
