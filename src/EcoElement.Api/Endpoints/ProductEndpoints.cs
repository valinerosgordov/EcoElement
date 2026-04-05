using EcoElement.Application.Services;
using EcoElement.Domain.Enums;

namespace EcoElement.Api.Endpoints;

public static class ProductEndpoints
{
    public static void MapProductEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/products").WithTags("Products");

        group.MapGet("/", async (ProductCategory? category, ProductService service, CancellationToken ct) =>
        {
            var result = await service.GetAllAsync(category, ct);
            return result.Match(Results.Ok, error => Results.Problem(error));
        });

        group.MapGet("/{slug}", async (string slug, ProductService service, CancellationToken ct) =>
        {
            var result = await service.GetBySlugAsync(slug, ct);
            return result.Match(Results.Ok, _ => Results.NotFound());
        });
    }
}
