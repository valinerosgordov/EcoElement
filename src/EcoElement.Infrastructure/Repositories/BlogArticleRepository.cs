using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class BlogArticleRepository(AppDbContext db) : IBlogArticleRepository
{
    public async Task<List<BlogArticle>> GetPublishedAsync(
        BlogArticleCategory? category = null,
        string? tag = null,
        int page = 1,
        int pageSize = 12,
        CancellationToken ct = default)
    {
        var query = PublishedQuery(category)
            .OrderByDescending(a => a.PublishedAt ?? a.CreatedAt);

        if (!HasTagFilter(tag))
        {
            return await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);
        }

        var normalizedTag = NormalizeTag(tag);
        var articles = await query.ToListAsync(ct);

        return articles
            .Where(a => HasTag(a.Tags, normalizedTag))
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();
    }

    public async Task<int> GetPublishedCountAsync(BlogArticleCategory? category = null, string? tag = null, CancellationToken ct = default)
    {
        var query = PublishedQuery(category);

        if (!HasTagFilter(tag))
            return await query.CountAsync(ct);

        var normalizedTag = NormalizeTag(tag);
        var tagLists = await query.Select(a => a.Tags).ToListAsync(ct);

        return tagLists.Count(tags => HasTag(tags, normalizedTag));
    }

    public Task<List<BlogArticle>> GetAllAsync(int page = 1, int pageSize = 50, CancellationToken ct = default) =>
        db.BlogArticles
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

    public Task<int> GetCountAsync(CancellationToken ct = default) =>
        db.BlogArticles.CountAsync(ct);

    public Task<BlogArticle?> GetBySlugAsync(string slug, bool publishedOnly = true, CancellationToken ct = default)
    {
        var query = db.BlogArticles.AsQueryable();
        if (publishedOnly)
            query = query.Where(a => a.IsPublished);

        return query.FirstOrDefaultAsync(a => a.Slug == slug, ct);
    }

    public Task<BlogArticle?> GetByIdAsync(int id, CancellationToken ct = default) =>
        db.BlogArticles.FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task<List<string>> GetPublishedTagsAsync(CancellationToken ct = default)
    {
        var tagLists = await db.BlogArticles
            .Where(a => a.IsPublished)
            .Select(a => a.Tags)
            .ToListAsync(ct);

        return tagLists
            .SelectMany(t => t)
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(t => t)
            .ToList();
    }

    public Task<bool> SlugExistsAsync(string slug, int? exceptId = null, CancellationToken ct = default)
    {
        var query = db.BlogArticles.Where(a => a.Slug == slug);
        if (exceptId.HasValue)
            query = query.Where(a => a.Id != exceptId.Value);

        return query.AnyAsync(ct);
    }

    public async Task<BlogArticle> AddAsync(BlogArticle article, CancellationToken ct = default)
    {
        db.BlogArticles.Add(article);
        await db.SaveChangesAsync(ct);
        return article;
    }

    public Task UpdateAsync(BlogArticle article, CancellationToken ct = default)
    {
        db.BlogArticles.Update(article);
        return db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var article = await db.BlogArticles.FindAsync([id], ct);
        if (article is null)
            return;

        db.BlogArticles.Remove(article);
        await db.SaveChangesAsync(ct);
    }

    private IQueryable<BlogArticle> PublishedQuery(BlogArticleCategory? category)
    {
        var query = db.BlogArticles.Where(a => a.IsPublished);

        if (category.HasValue)
            query = query.Where(a => a.Category == category.Value);

        return query;
    }

    private static bool HasTagFilter(string? tag) =>
        !string.IsNullOrWhiteSpace(tag);

    private static string NormalizeTag(string? tag) =>
        tag?.Trim().ToLowerInvariant() ?? string.Empty;

    private static bool HasTag(IEnumerable<string> tags, string normalizedTag) =>
        tags.Any(t => string.Equals(t.Trim(), normalizedTag, StringComparison.OrdinalIgnoreCase));
}
