using System.Security.Claims;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class OrderEndpoints
{
    public static void MapOrderEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/orders")
            .WithTags("Orders")
            .RequireAuthorization();

        // Guest order — no auth required
        app.MapPost("/api/orders/guest", async (CreateGuestOrderDto dto, OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.CreateGuestAsync(dto, ct);
            return result.Match(
                order => Results.Created($"/api/orders/{order.Id}", order),
                error => Results.BadRequest(new { error }));
        }).WithTags("Orders");

        group.MapPost("/", async (CreateOrderDto dto, ClaimsPrincipal claims, OrderService orderService, CancellationToken ct) =>
        {
            if (!int.TryParse(claims.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();
            var result = await orderService.CreateAsync(userId, dto, ct);
            return result.Match(
                order => Results.Created($"/api/orders/{order.Id}", order),
                error => Results.BadRequest(new { error }));
        });

        group.MapGet("/", async (ClaimsPrincipal claims, OrderService orderService, CancellationToken ct) =>
        {
            if (!int.TryParse(claims.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();
            var result = await orderService.GetByUserAsync(userId, ct);
            return result.Match(
                orders => Results.Ok(orders),
                error => Results.BadRequest(new { error }));
        });
    }
}
