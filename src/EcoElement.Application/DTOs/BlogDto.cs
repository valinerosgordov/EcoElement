using EcoElement.Domain.Enums;

namespace EcoElement.Application.DTOs;

public record BlogArticleListDto
{
    public int Id { get; init; }
    public required string Title { get; init; }
    public required string Slug { get; init; }
    public required string Excerpt { get; init; }
    public string? CoverImageUrl { get; init; }
    public BlogArticleCategory Category { get; init; }
    public string? Subcategory { get; init; }
    public string? VideoUrl { get; init; }
    public required List<string> Tags { get; init; }
    public string? SourceUrl { get; init; }
    public string? SourceName { get; init; }
    public bool IsPublished { get; init; }
    public DateTime? PublishedAt { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime? UpdatedAt { get; init; }
}

public sealed record BlogArticleDto : BlogArticleListDto
{
    public string? ContentHtml { get; init; }
}

public sealed record BlogArticlePagedResponseDto
{
    public required List<BlogArticleListDto> Articles { get; init; }
    public int TotalCount { get; init; }
    public int Page { get; init; }
    public int PageSize { get; init; }
}

public sealed record UpsertBlogArticleDto
{
    public required string Title { get; init; }
    public string? Slug { get; init; }
    public required string Excerpt { get; init; }
    public string? ContentHtml { get; init; }
    public string? CoverImageUrl { get; init; }
    public BlogArticleCategory Category { get; init; } = BlogArticleCategory.UsefulMaterials;
    public string? Subcategory { get; init; }
    public string? VideoUrl { get; init; }
    public List<string> Tags { get; init; } = [];
    public string? SourceUrl { get; init; }
    public string? SourceName { get; init; }
    public bool IsPublished { get; init; }
}

public sealed record ParseBlogArticleRequestDto
{
    public required string Url { get; init; }
    public BlogArticleCategory? Category { get; init; }
    public string? Subcategory { get; init; }
    public List<string> Tags { get; init; } = [];
}

public sealed record ParsedBlogArticleDto
{
    public required string Title { get; init; }
    public required string Slug { get; init; }
    public required string Excerpt { get; init; }
    public string? ContentHtml { get; init; }
    public string? CoverImageUrl { get; init; }
    public required string SourceUrl { get; init; }
    public required string SourceName { get; init; }
    public BlogArticleCategory Category { get; init; } = BlogArticleCategory.UsefulMaterials;
    public string? Subcategory { get; init; }
    public string? VideoUrl { get; init; }
    public required List<string> Tags { get; init; }
}
