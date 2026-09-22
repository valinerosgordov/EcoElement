using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Persistence;

public static partial class DbSeeder
{
    private static async Task SeedCatalogUpdatesAsync(AppDbContext db)
    {
        var products = await db.Products.ToListAsync();
        var slugs = products.Select(p => p.Slug).ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var product in products.Where(p => string.IsNullOrWhiteSpace(p.Slug)))
        {
            var candidate = SlugHelper.ToSlug(product.Name);
            if (!slugs.Add(candidate))
            {
                candidate = $"{candidate}-{product.Id}";
                while (!slugs.Add(candidate)) candidate += "-item";
            }
            product.Slug = candidate;
        }
        await db.SaveChangesAsync();

        const string marker = "catalog.pastila-50g.20260922";
        var applied = await db.Database.SqlQueryRaw<int>(
            """SELECT COUNT(*) AS "Value" FROM "ImportMarkers" WHERE "Key" = {0}""", marker).SingleAsync();
        if (applied > 0) return;

        // Separate SKUs: retain existing packs, their prices and all admin edits.
        await using var transaction = await db.Database.BeginTransactionAsync();
        foreach (var (flavour, suffix) in new[] { ("Малина", "malina"), ("Смородина", "smorodina"), ("Клубника", "klubnika") })
        {
            var slug = $"pastila-{suffix}-50g";
            if (products.Any(p => p.Slug == slug)) continue;
            var original = products.SingleOrDefault(p => p.Slug == $"pastila-{suffix}");
            db.Products.Add(new Product
            {
                Name = $"Пастила {flavour}, 50 г",
                Slug = slug,
                Description = $"Хрустящая пастила «{flavour}». Масса нетто — 50 г.",
                ShortDescription = $"Вкус: {flavour}. Упаковка 50 г.",
                Category = original?.Category ?? ProductCategory.Health,
                Ingredients = original?.Ingredients,
                ImageUrls = original is null ? [] : [.. original.ImageUrls],
                Price = 350m,
                SortOrder = (original?.SortOrder ?? 10) + 20,
                IsAvailable = true,
            });
        }
        await db.SaveChangesAsync();
        await db.Database.ExecuteSqlRawAsync(
            """INSERT INTO "ImportMarkers" ("Key", "AppliedAt") VALUES ({0}, {1})""", marker, DateTime.UtcNow.ToString("O"));
        await transaction.CommitAsync();
    }
}
