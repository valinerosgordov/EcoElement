using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class ContentEndpoints
{
    public static void MapContentEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/content").WithTags("Content");

        group.MapGet("/certificates", async (ContentService service, CancellationToken ct) =>
        {
            var result = await service.GetCertificatesAsync(ct);
            return result.Match(Results.Ok, error => Results.Problem(error));
        });

        group.MapGet("/promotions", async (ContentService service, CancellationToken ct) =>
        {
            var result = await service.GetActivePromotionsAsync(ct);
            return result.Match(Results.Ok, error => Results.Problem(error));
        });
    }
}
