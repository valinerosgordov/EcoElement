using System.Text.Json;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Persistence;

public static partial class DbSeeder
{
    private static async Task<bool> HasImportAsync(AppDbContext db, string key) => await db.Database
        .SqlQueryRaw<int>("""SELECT COUNT(*) AS "Value" FROM "ImportMarkers" WHERE "Key" = {0}""", key).SingleAsync() > 0;

    private static Task MarkImportAsync(AppDbContext db, string key) => db.Database.ExecuteSqlRawAsync(
        """INSERT OR IGNORE INTO "ImportMarkers" ("Key", "AppliedAt") VALUES ({0}, {1})""", key, DateTime.UtcNow.ToString("O"));

    private static async Task<List<T>> ReadImportAsync<T>(string file)
    {
        await using var stream = typeof(DbSeeder).Assembly.GetManifestResourceStream($"EcoElement.Infrastructure.Persistence.Data.{file}")
            ?? throw new InvalidOperationException($"Missing content manifest: {file}");
        return await JsonSerializer.DeserializeAsync<List<T>>(stream, JsonOptions) ?? [];
    }

    private static async Task SeedImportedReviewGroupsAsync(AppDbContext db)
    {
        const string marker = "reviews.eco-element10.groups.v1";
        if (await HasImportAsync(db, marker)) return;
        var associations = await ReadImportAsync<ImportedReviewGroup>("imported-review-groups.json");
        var products = await db.Products.ToDictionaryAsync(p => p.Id, p => p.Slug);
        var reviews = await db.Reviews.ToListAsync();
        await using var transaction = await db.Database.BeginTransactionAsync();
        foreach (var review in reviews)
        {
            var source = associations.FirstOrDefault(a => a.AuthorName == review.AuthorName && a.CreatedAt == review.CreatedAt);
            if (source is not null)
            {
                review.ProductGroupKeys = source.ProductGroupKeys;
                // Keep existing case-study links; imported text links had lost source grouping.
                if (review.ImageUrls is not { Count: > 0 }) review.ProductId = null;
            }
            else if (review.ProductId is int id && products.TryGetValue(id, out var slug) && ReviewProductGroups.ForProduct(slug) is string key)
            {
                review.ProductGroupKeys = [key];
            }
        }
        await db.SaveChangesAsync();
        await MarkImportAsync(db, marker);
        await transaction.CommitAsync();
    }

    private static async Task SeedImportedDoctorMaterialsAsync(AppDbContext db)
    {
        const string marker = "doctors.eco-element10.materials.v1";
        if (await HasImportAsync(db, marker)) return;
        var materials = await ReadImportAsync<ImportedDoctorMaterial>("imported-doctor-materials.json");
        var slugs = (await db.BlogArticles.Select(a => a.Slug).ToListAsync()).ToHashSet();
        await using var transaction = await db.Database.BeginTransactionAsync();
        for (var i = 0; i < materials.Count; i++)
        {
            var item = materials[i];
            if (!slugs.Add(item.Slug)) continue;
            db.BlogArticles.Add(new BlogArticle
            {
                Title = item.Title, Slug = item.Slug, Excerpt = item.Title,
                Category = BlogArticleCategory.Doctors, Subcategory = item.Subcategory,
                VideoUrl = item.VideoUrl, SourceUrl = item.SourceUrl, SourceName = "EcoElement",
                Tags = ["Для врачей", item.Subcategory], IsPublished = true,
                CreatedAt = new DateTime(2026, 9, 12, 0, 0, 0, DateTimeKind.Utc).AddMinutes(-i),
                PublishedAt = new DateTime(2026, 9, 12, 0, 0, 0, DateTimeKind.Utc).AddMinutes(-i),
            });
        }
        // Hide untouched demo materials; retain their records and any administrator edits.
        var demos = await db.BlogArticles.Where(a => a.Slug == "nfo-lipid-balans-video-dlya-vrachey" || a.Slug == "rol-pnzhk-v-praktike-vracha").ToListAsync();
        foreach (var demo in demos.Where(a => a.UpdatedAt == null)) demo.IsPublished = false;
        await db.SaveChangesAsync();
        await MarkImportAsync(db, marker);
        await transaction.CommitAsync();
    }

    private sealed record ImportedReviewGroup(string AuthorName, DateTime CreatedAt, List<string> ProductGroupKeys);
    private sealed record ImportedDoctorMaterial(string Title, string Slug, string Subcategory, string? VideoUrl, string? SourceUrl);
}
