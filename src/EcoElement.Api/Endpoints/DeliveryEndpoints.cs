using EcoElement.Application.DTOs;
using EcoElement.Infrastructure.Delivery;

namespace EcoElement.Api.Endpoints;

public static class DeliveryEndpoints
{
    public static void MapDeliveryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/delivery").WithTags("Delivery").RequireRateLimiting("delivery");

        group.MapGet("/calculate", async (string city, decimal? weight, CdekService cdek, YandexDeliveryService yandex, DalliService dalli, ILoggerFactory loggerFactory, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(city))
                return Results.BadRequest(new { error = "Не указан город доставки" });

            var w = weight ?? 500;
            var logger = loggerFactory.CreateLogger("Delivery");

            // Each provider is isolated: a failure or timeout in one must not drop the
            // options from the others (previously Task.WhenAll surfaced the first
            // exception as a 500 and lost every result, blanking the whole checkout).
            async Task<List<DeliveryOptionDto>> SafeCalculateAsync(string provider, Func<CancellationToken, Task<List<DeliveryOptionDto>>> calculate)
            {
                try
                {
                    using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
                    timeout.CancelAfter(TimeSpan.FromSeconds(8));
                    return await calculate(timeout.Token);
                }
                catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
                {
                    logger.LogWarning(ex, "Delivery provider {Provider} failed for city {City}", provider, city);
                    return [];
                }
            }

            var results = await Task.WhenAll(
                SafeCalculateAsync("CDEK", t => cdek.CalculateAsync(city, w / 1000, t)),
                SafeCalculateAsync("Yandex", t => yandex.CalculateAsync(city, w / 1000, t)),
                SafeCalculateAsync("Dalli", t => dalli.CalculateAsync(city, w / 1000, t)));

            var options = results.SelectMany(r => r).ToList();
            return Results.Ok(options);
        });

        group.MapGet("/points/cdek", async (string city, CdekService cdek, CancellationToken ct) =>
        {
            var points = await cdek.GetPickupPointsAsync(city, ct);
            return Results.Ok(points);
        });

        group.MapGet("/points/boxberry", async (string city, BoxberryService boxberry, CancellationToken ct) =>
        {
            var points = await boxberry.GetPickupPointsAsync(city, ct);
            return Results.Ok(points);
        });
    }
}
