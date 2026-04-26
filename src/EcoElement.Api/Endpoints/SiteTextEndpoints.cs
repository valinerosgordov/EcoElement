using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class SiteTextEndpoints
{
    public static void MapSiteTextEndpoints(this IEndpointRouteBuilder app)
    {
        // Public — get all texts as map for frontend
        app.MapGet("/api/content/texts", async (SiteTextService svc, CancellationToken ct) =>
        {
            var map = await svc.GetMapAsync(ct);
            return Results.Ok(map);
        }).WithTags("Content");

        // Admin — list and edit
        var admin = app.MapGroup("/api/admin/texts")
            .WithTags("AdminContent")
            .RequireAuthorization("Admin");

        admin.MapGet("/", async (SiteTextService svc, CancellationToken ct) =>
        {
            var texts = await svc.GetAllAsync(ct);
            return Results.Ok(texts);
        });

        admin.MapPut("/{key}", async (string key, UpdateSiteTextDto dto, SiteTextService svc, CancellationToken ct) =>
        {
            await svc.UpdateAsync(key, dto.Value, ct);
            return Results.NoContent();
        });
    }
}
