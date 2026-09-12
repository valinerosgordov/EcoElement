using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class BlogArticleService(IBlogArticleRepository repository)
{
    public async Task<BlogArticlePagedResponseDto> GetPublishedAsync(
        BlogArticleCategory? category = null,
        string? tag = null,
        int page = 1,
        int pageSize = 12,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var articles = await repository.GetPublishedAsync(category, tag, page, pageSize, ct);
        var count = await repository.GetPublishedCountAsync(category, tag, ct);

        return new BlogArticlePagedResponseDto
        {
            Articles = articles.Select(MapList).ToList(),
            TotalCount = count,
            Page = page,
            PageSize = pageSize,
        };
    }

    public async Task<BlogArticlePagedResponseDto> GetAllAdminAsync(int page = 1, int pageSize = 50, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var articles = await repository.GetAllAsync(page, pageSize, ct);
        var count = await repository.GetCountAsync(ct);

        return new BlogArticlePagedResponseDto
        {
            Articles = articles.Select(MapList).ToList(),
            TotalCount = count,
            Page = page,
            PageSize = pageSize,
        };
    }

    public async Task<Result<BlogArticleDto>> GetPublishedBySlugAsync(string slug, CancellationToken ct = default)
    {
        var article = await repository.GetBySlugAsync(slug, publishedOnly: true, ct);
        return article is null
            ? Result<BlogArticleDto>.Failure("Статья не найдена")
            : Result<BlogArticleDto>.Success(MapDetail(article));
    }

    public async Task<Result<BlogArticleDto>> GetAdminByIdAsync(int id, CancellationToken ct = default)
    {
        var article = await repository.GetByIdAsync(id, ct);
        return article is null
            ? Result<BlogArticleDto>.Failure("Статья не найдена")
            : Result<BlogArticleDto>.Success(MapDetail(article));
    }

    public Task<List<string>> GetTagsAsync(CancellationToken ct = default) =>
        repository.GetPublishedTagsAsync(ct);

    public async Task<Result<BlogArticleDto>> CreateAsync(UpsertBlogArticleDto dto, CancellationToken ct = default)
    {
        var validation = Validate(dto);
        if (validation is not null)
            return Result<BlogArticleDto>.Failure(validation);

        var now = DateTime.UtcNow;
        var slug = await MakeUniqueSlugAsync(dto.Slug, dto.Title, exceptId: null, ct);

        var article = new BlogArticle
        {
            Title = dto.Title.Trim(),
            Slug = slug,
            Excerpt = dto.Excerpt.Trim(),
            ContentHtml = HtmlSanitizer.Sanitize(dto.ContentHtml),
            CoverImageUrl = NormalizeOptional(dto.CoverImageUrl),
            Category = dto.Category,
            Subcategory = NormalizeOptional(dto.Subcategory),
            VideoUrl = NormalizeOptional(dto.VideoUrl),
            Tags = NormalizeTags(dto.Tags),
            SourceUrl = NormalizeOptional(dto.SourceUrl),
            SourceName = NormalizeOptional(dto.SourceName),
            IsPublished = dto.IsPublished,
            PublishedAt = dto.IsPublished ? now : null,
            CreatedAt = now,
        };

        var created = await repository.AddAsync(article, ct);
        return Result<BlogArticleDto>.Success(MapDetail(created));
    }

    public async Task<Result<BlogArticleDto>> UpdateAsync(int id, UpsertBlogArticleDto dto, CancellationToken ct = default)
    {
        var article = await repository.GetByIdAsync(id, ct);
        if (article is null)
            return Result<BlogArticleDto>.Failure("Статья не найдена");

        var validation = Validate(dto);
        if (validation is not null)
            return Result<BlogArticleDto>.Failure(validation);

        article.Title = dto.Title.Trim();
        article.Slug = await MakeUniqueSlugAsync(dto.Slug, dto.Title, id, ct);
        article.Excerpt = dto.Excerpt.Trim();
        article.ContentHtml = HtmlSanitizer.Sanitize(dto.ContentHtml);
        article.CoverImageUrl = NormalizeOptional(dto.CoverImageUrl);
        article.Category = dto.Category;
        article.Subcategory = NormalizeOptional(dto.Subcategory);
        article.VideoUrl = NormalizeOptional(dto.VideoUrl);
        article.Tags = NormalizeTags(dto.Tags);
        article.SourceUrl = NormalizeOptional(dto.SourceUrl);
        article.SourceName = NormalizeOptional(dto.SourceName);

        if (dto.IsPublished && !article.IsPublished)
            article.PublishedAt = DateTime.UtcNow;
        if (!dto.IsPublished)
            article.PublishedAt = null;

        article.IsPublished = dto.IsPublished;
        article.UpdatedAt = DateTime.UtcNow;

        await repository.UpdateAsync(article, ct);
        return Result<BlogArticleDto>.Success(MapDetail(article));
    }

    public async Task<Result<bool>> PublishAsync(int id, CancellationToken ct = default)
    {
        var article = await repository.GetByIdAsync(id, ct);
        if (article is null)
            return Result<bool>.Failure("Статья не найдена");

        article.IsPublished = true;
        article.PublishedAt ??= DateTime.UtcNow;
        article.UpdatedAt = DateTime.UtcNow;
        await repository.UpdateAsync(article, ct);
        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> UnpublishAsync(int id, CancellationToken ct = default)
    {
        var article = await repository.GetByIdAsync(id, ct);
        if (article is null)
            return Result<bool>.Failure("Статья не найдена");

        article.IsPublished = false;
        article.PublishedAt = null;
        article.UpdatedAt = DateTime.UtcNow;
        await repository.UpdateAsync(article, ct);
        return Result<bool>.Success(true);
    }

    public Task DeleteAsync(int id, CancellationToken ct = default) =>
        repository.DeleteAsync(id, ct);

    private async Task<string> MakeUniqueSlugAsync(string? requestedSlug, string title, int? exceptId, CancellationToken ct)
    {
        var baseSlug = SlugHelper.ToSlug(string.IsNullOrWhiteSpace(requestedSlug) ? title : requestedSlug);
        var slug = baseSlug;
        var suffix = 2;

        while (await repository.SlugExistsAsync(slug, exceptId, ct))
            slug = $"{baseSlug}-{suffix++}";

        return slug;
    }

    private static string? Validate(UpsertBlogArticleDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            return "Укажите заголовок";
        if (string.IsNullOrWhiteSpace(dto.Excerpt))
            return "Укажите краткое описание";
        if (dto.Title.Trim().Length > 500)
            return "Название должно содержать не более 500 символов";
        if (!Enum.IsDefined(dto.Category))
            return "Выберите категорию материала";
        if (!IsContentUrl(dto.SourceUrl) || !IsContentUrl(dto.VideoUrl) || !IsContentUrl(dto.CoverImageUrl))
            return "Используйте ссылку HTTP/HTTPS или путь к файлу на сайте";
        return null;
    }

    private static bool IsContentUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return true;
        value = value.Trim();
        if (value.Any(char.IsControl) || value.Contains('\\')) return false;
        return value.StartsWith('/') && !value.StartsWith("//")
            || Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https";
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static List<string> NormalizeTags(IEnumerable<string>? tags) =>
        tags?
            .Select(t => t.Trim())
            .Where(t => t.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToList() ?? [];

    private static BlogArticleListDto MapList(BlogArticle article) => new()
    {
        Id = article.Id,
        Title = article.Title,
        Slug = article.Slug,
        Excerpt = article.Excerpt,
        CoverImageUrl = article.CoverImageUrl,
        Category = article.Category,
        Subcategory = article.Subcategory,
        VideoUrl = article.VideoUrl,
        Tags = article.Tags,
        SourceUrl = article.SourceUrl,
        SourceName = article.SourceName,
        IsPublished = article.IsPublished,
        PublishedAt = article.PublishedAt,
        CreatedAt = article.CreatedAt,
        UpdatedAt = article.UpdatedAt,
    };

    private static BlogArticleDto MapDetail(BlogArticle article) => new()
    {
        Id = article.Id,
        Title = article.Title,
        Slug = article.Slug,
        Excerpt = article.Excerpt,
        ContentHtml = article.ContentHtml,
        CoverImageUrl = article.CoverImageUrl,
        Category = article.Category,
        Subcategory = article.Subcategory,
        VideoUrl = article.VideoUrl,
        Tags = article.Tags,
        SourceUrl = article.SourceUrl,
        SourceName = article.SourceName,
        IsPublished = article.IsPublished,
        PublishedAt = article.PublishedAt,
        CreatedAt = article.CreatedAt,
        UpdatedAt = article.UpdatedAt,
    };
}
