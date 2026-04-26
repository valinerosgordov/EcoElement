using System.Security.Claims;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class BonusEndpoints
{
    public static void MapBonusEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/bonuses")
            .WithTags("Bonuses")
            .RequireAuthorization();

        group.MapGet("/", async (ClaimsPrincipal claims, BonusService svc, CancellationToken ct) =>
        {
            if (!int.TryParse(claims.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();

            var balance = await svc.GetBalanceAsync(userId, ct);
            return Results.Ok(balance);
        });
    }
}
