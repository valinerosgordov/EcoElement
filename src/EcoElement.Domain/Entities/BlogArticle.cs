using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Entities;

public sealed class BlogArticle
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Slug { get; set; }
    public required string Excerpt { get; set; }
    public string? ContentHtml { get; set; }
    public string? CoverImageUrl { get; set; }
    public BlogArticleCategory Category { get; set; } = BlogArticleCategory.UsefulMaterials;
    public string? Subcategory { get; set; }
    public string? VideoUrl { get; set; }
    public List<string> Tags { get; set; } = [];
    public string? SourceUrl { get; set; }
    public string? SourceName { get; set; }
    public bool IsPublished { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
