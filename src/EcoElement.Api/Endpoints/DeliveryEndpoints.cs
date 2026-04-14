using EcoElement.Application.DTOs;
using EcoElement.Infrastructure.Delivery;

namespace EcoElement.Api.Endpoints;

public static class DeliveryEndpoints
{
    public static void MapDeliveryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/delivery").WithTags("Delivery");

        group.MapGet("/calculate", async (string city, decimal? weight, CdekService cdek, BoxberryService boxberry, YandexDeliveryService yandex, CancellationToken ct) =>
        {
            var w = weight ?? 500;
            var tasks = new[]
            {
                cdek.CalculateAsync(city, w / 1000, ct),
                boxberry.CalculateAsync(city, w, ct),
                yandex.CalculateAsync(city, w / 1000, ct),
            };

            var results = await Task.WhenAll(tasks);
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
