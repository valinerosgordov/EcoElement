using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

namespace EcoElement.Api.Endpoints;

public static class InquiryEndpoints
{
    public static void MapInquiryEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/inquiries", async (CreateInquiryDto dto, InquiryService service, CancellationToken ct) =>
        {
            var result = await service.CreateAsync(dto, ct);
            return result.Match(
                id => Results.Created($"/api/inquiries/{id}", new { id }),
                error => Results.Problem(detail: error, statusCode: StatusCodes.Status400BadRequest));
        }).WithTags("Inquiries").RequireRateLimiting("public-write");
    }
}
