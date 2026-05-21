using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Interfaces;

public interface IBlogArticleRepository
{
    Task<List<BlogArticle>> GetPublishedAsync(BlogArticleCategory? category = null, string? tag = null, int page = 1, int pageSize = 12, CancellationToken ct = default);
    Task<int> GetPublishedCountAsync(BlogArticleCategory? category = null, string? tag = null, CancellationToken ct = default);
    Task<List<BlogArticle>> GetAllAsync(int page = 1, int pageSize = 50, CancellationToken ct = default);
    Task<int> GetCountAsync(CancellationToken ct = default);
    Task<BlogArticle?> GetBySlugAsync(string slug, bool publishedOnly = true, CancellationToken ct = default);
    Task<BlogArticle?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<List<string>> GetPublishedTagsAsync(CancellationToken ct = default);
    Task<bool> SlugExistsAsync(string slug, int? exceptId = null, CancellationToken ct = default);
    Task<BlogArticle> AddAsync(BlogArticle article, CancellationToken ct = default);
    Task UpdateAsync(BlogArticle article, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}
