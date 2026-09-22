using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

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
        await RepairCopiedPastilaIngredientsAsync(db, products);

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
                Ingredients = ExtractPastilaIngredients(original?.Ingredients),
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

    private static string? ExtractPastilaIngredients(string? source)
    {
        if (string.IsNullOrWhiteSpace(source)) return source;
        // Some live legacy fields contain an entire 100 g product description.
        // Reuse only the composition, excluding pack weight/count and marketing copy.
        var match = Regex.Match(source,
            @"СОСТАВ\s*:\s*(.*?)(?=\s*(?:ПИЩЕВАЯ\s+ЦЕННОСТЬ|ВЕС|СРОК\s+ХРАНЕНИЯ)\s*[:\-]|$)",
            RegexOptions.IgnoreCase | RegexOptions.Singleline | RegexOptions.CultureInvariant,
            TimeSpan.FromMilliseconds(100));
        return match.Success ? match.Groups[1].Value.Trim() : source;
    }

    private static async Task RepairCopiedPastilaIngredientsAsync(AppDbContext db, List<Product> products)
    {
        const string marker = "catalog.pastila-50g-ingredients.20260923";
        if (await db.Database.SqlQueryRaw<int>(
                """SELECT COUNT(*) AS "Value" FROM "ImportMarkers" WHERE "Key" = {0}""", marker).SingleAsync() > 0)
            return;
        await using var transaction = await db.Database.BeginTransactionAsync();
        foreach (var suffix in new[] { "malina", "smorodina", "klubnika" })
        {
            var original = products.SingleOrDefault(p => p.Slug == $"pastila-{suffix}");
            var smallPack = products.SingleOrDefault(p => p.Slug == $"pastila-{suffix}-50g");
            // Correct only our exact copied value; preserve subsequent manual edits.
            if (original is not null && smallPack is not null && smallPack.Ingredients == original.Ingredients)
                smallPack.Ingredients = ExtractPastilaIngredients(original.Ingredients);
        }
        await db.SaveChangesAsync();
        await db.Database.ExecuteSqlRawAsync(
            """INSERT INTO "ImportMarkers" ("Key", "AppliedAt") VALUES ({0}, {1})""", marker, DateTime.UtcNow.ToString("O"));
        await transaction.CommitAsync();
    }
}
