using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;

namespace EcoElement.Api.Endpoints;

public static class ReviewEndpoints
{
    public static void MapReviewEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/reviews").WithTags("Reviews");
        group.MapGet("/groups", () => Results.Ok(ReviewProductGroups.All));

        group.MapGet("/", async (int? productId, ReviewService service, CancellationToken ct) =>
        {
            var result = await service.GetApprovedAsync(productId, ct);
            return result.Match(Results.Ok, error => Results.Problem(error));
        });

        group.MapPost("/", async (CreateReviewDto dto, ReviewService service, CancellationToken ct) =>
        {
            var result = await service.CreateAsync(dto, ct);
            return result.Match(
                review => Results.Created($"/api/reviews/{review.Id}", review),
                error => Results.Problem(detail: error, statusCode: StatusCodes.Status400BadRequest));
        }).RequireRateLimiting("public-write");
    }
}
