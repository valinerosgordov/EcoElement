using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Parsing;

namespace EcoElement.Api.Endpoints;

public static class BlogEndpoints
{
    public static void MapBlogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/blog").WithTags("Blog");

        group.MapGet("/articles", async (
            BlogArticleCategory? category,
            string? tag,
            int? page,
            int? pageSize,
            BlogArticleService service,
            CancellationToken ct) =>
        {
            var result = await service.GetPublishedAsync(category, tag, page ?? 1, pageSize ?? 12, ct);
            return Results.Ok(result);
        });

        group.MapGet("/articles/{slug}", async (string slug, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.GetPublishedBySlugAsync(slug, ct);
            return result.Match(
                article => Results.Ok(article),
                error => Results.NotFound(new { error }));
        });

        group.MapGet("/tags", async (BlogArticleService service, CancellationToken ct) =>
        {
            var tags = await service.GetTagsAsync(ct);
            return Results.Ok(tags);
        });
    }

    public static void MapAdminBlogEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/blog")
            .WithTags("AdminBlog")
            .RequireAuthorization("Admin");

        group.MapGet("/articles", async (int? page, int? pageSize, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.GetAllAdminAsync(page ?? 1, pageSize ?? 50, ct);
            return Results.Ok(result);
        });

        group.MapGet("/articles/{id:int}", async (int id, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.GetAdminByIdAsync(id, ct);
            return result.Match(
                article => Results.Ok(article),
                error => Results.NotFound(new { error }));
        });

        group.MapPost("/articles", async (UpsertBlogArticleDto dto, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.CreateAsync(dto, ct);
            return result.Match(
                article => Results.Created($"/api/blog/articles/{article.Slug}", article),
                error => Results.BadRequest(new { error }));
        });

        group.MapPut("/articles/{id:int}", async (int id, UpsertBlogArticleDto dto, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.UpdateAsync(id, dto, ct);
            return result.Match(
                article => Results.Ok(article),
                error => Results.BadRequest(new { error }));
        });

        group.MapPost("/articles/{id:int}/publish", async (int id, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.PublishAsync(id, ct);
            return result.Match(
                _ => Results.Ok(),
                error => Results.NotFound(new { error }));
        });

        group.MapPost("/articles/{id:int}/unpublish", async (int id, BlogArticleService service, CancellationToken ct) =>
        {
            var result = await service.UnpublishAsync(id, ct);
            return result.Match(
                _ => Results.Ok(),
                error => Results.NotFound(new { error }));
        });

        group.MapDelete("/articles/{id:int}", async (int id, BlogArticleService service, CancellationToken ct) =>
        {
            await service.DeleteAsync(id, ct);
            return Results.NoContent();
        });

        group.MapPost("/parse-url", async (ParseBlogArticleRequestDto dto, BlogArticleParser parser, CancellationToken ct) =>
        {
            var result = await parser.ParseAsync(dto.Url, ct);
            return result.Match(
                parsed => Results.Ok(parsed),
                error => Results.BadRequest(new { error }));
        });
    }
}
