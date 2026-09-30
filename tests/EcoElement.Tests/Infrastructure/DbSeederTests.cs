using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using NSubstitute;

namespace EcoElement.Tests.Infrastructure;

public sealed class DbSeederTests
{
    [Fact]
    public async Task SeedAsync_SmallPacksCopyOnlyComposition_RepairPreservesOriginalAndAdminEdits()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var environment = Substitute.For<IHostEnvironment>();
        environment.EnvironmentName.Returns(Environments.Development);
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(new ConfigurationBuilder().Build());
        services.AddSingleton(environment);
        services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        await using var provider = services.BuildServiceProvider();
        await DbSeeder.SeedAsync(provider);
        using var scope = provider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        const string legacyText = "Описание. СОСТАВ: Яблоки, сок. ПИЩЕВАЯ ЦЕННОСТЬ:- 363 Ккал. ВЕС: 100г Внутри 16-20 пастилок.";
        var original = await db.Products.SingleAsync(p => p.Slug == "pastila-malina", ct);
        original.Ingredients = legacyText;
        var small = await db.Products.SingleAsync(p => p.Slug == "pastila-malina-50g", ct);
        small.Ingredients = legacyText;
        var edited = await db.Products.SingleAsync(p => p.Slug == "pastila-klubnika-50g", ct);
        edited.Ingredients = "Состав от администратора";
        // Simulate an upgrade from the initial release, before its repair marker existed.
        await db.SaveChangesAsync(ct);
        await db.Database.ExecuteSqlRawAsync("DELETE FROM ImportMarkers WHERE Key = 'catalog.pastila-50g-ingredients.20260923'", ct);
        await DbSeeder.SeedAsync(provider);
        (await db.Products.AsNoTracking().SingleAsync(p => p.Id == small.Id, ct)).Ingredients.Should().Be("Яблоки, сок.");
        (await db.Products.AsNoTracking().SingleAsync(p => p.Id == original.Id, ct)).Ingredients.Should().Be(legacyText);
        (await db.Products.AsNoTracking().SingleAsync(p => p.Id == edited.Id, ct)).Ingredients.Should().Be("Состав от администратора");
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task SeedAsync_ImportsContentAndPreservesAdminChanges(bool existingSchema)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync();
        var environment = Substitute.For<IHostEnvironment>();
        environment.EnvironmentName.Returns(Environments.Development);
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(new ConfigurationBuilder().Build());
        services.AddSingleton(environment);
        services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        await using var provider = services.BuildServiceProvider();

        if (existingSchema)
        {
            using var oldScope = provider.CreateScope();
            var oldDb = oldScope.ServiceProvider.GetRequiredService<AppDbContext>();
            await oldDb.Database.EnsureCreatedAsync();
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Reviews] DROP COLUMN [ProductGroupKeys]");
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Orders] DROP COLUMN [PaymentAccessTokenHash]");
            await oldDb.Database.ExecuteSqlRawAsync("DROP INDEX [IX_Payments_IdempotenceKey]");
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Payments] DROP COLUMN [IdempotenceKey]");
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Payments] DROP COLUMN [RequestJson]");
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Products] DROP COLUMN [ActionTitle]", TestContext.Current.CancellationToken);
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Products] DROP COLUMN [IndicationsTitle]", TestContext.Current.CancellationToken);
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Products] DROP COLUMN [IngredientsTitle]", TestContext.Current.CancellationToken);
            await oldDb.Database.ExecuteSqlRawAsync("ALTER TABLE [Products] DROP COLUMN [UsageTitle]", TestContext.Current.CancellationToken);
        }

        await DbSeeder.SeedAsync(provider);

        using var scope = provider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        (await db.Products.CountAsync()).Should().Be(17);
        var smallPacks = await db.Products.Where(p => p.Slug.EndsWith("-50g")).ToListAsync();
        smallPacks.Should().HaveCount(3).And.OnlyContain(p => p.Price == 350m && p.Name.EndsWith("50 г"));
        (await db.Products.SingleAsync(p => p.Slug == "pastila-malina")).Price.Should().Be(599m);
        var renamedProduct = await db.Products.SingleAsync(p => p.Slug == "sorbent-600", TestContext.Current.CancellationToken);
        renamedProduct.ActionTitle.Should().BeNull();
        renamedProduct.IndicationsTitle.Should().BeNull();
        renamedProduct.IngredientsTitle.Should().BeNull();
        renamedProduct.UsageTitle.Should().BeNull();
        renamedProduct.ActionTitle = "Полезные свойства";
        renamedProduct.IndicationsTitle = "Когда принимать";
        renamedProduct.IngredientsTitle = "Компоненты";
        renamedProduct.UsageTitle = "Как принимать";
        var reviews = await db.Reviews.Include(review => review.Product).ToListAsync();
        reviews.Should().HaveCount(106);
        reviews.Where(review => review.ProductId.HasValue).Should().OnlyContain(review => review.Product != null);
        var photos = reviews.Where(review => review.ImageUrls is { Count: > 0 }).ToList();
        photos.Should().HaveCount(10);
        photos.Single(review => review.AuthorName == "Андрей Рощин").Product!.Slug.Should().Be("gel-balzam");
        photos.Where(r => r.AuthorName != "Андрей Рощин" && r.AuthorName != "Рожков Андрей Александрович")
            .Should().OnlyContain(r => r.ProductGroupKeys.Contains("Enter"));
        reviews.Single(r => r.AuthorName == "Залина").ProductGroupKeys.Should().Contain("Enter");
        reviews.Where(r => r.AuthorName == "Ольга, мама малыша 7 месяцев").SelectMany(r => r.ProductGroupKeys)
            .Should().BeEquivalentTo(["Enter", "Antinasmork"]);
        var repository = new ReviewRepository(db);
        (await repository.GetApprovedAsync(1)).Select(r => r.Id).Should().BeEquivalentTo((await repository.GetApprovedAsync(2)).Select(r => r.Id));
        var doctors = await db.BlogArticles.Where(a => a.Category == EcoElement.Domain.Enums.BlogArticleCategory.Doctors && a.IsPublished).ToListAsync();
        doctors.Should().HaveCount(17);
        doctors.Count(a => a.VideoUrl != null).Should().Be(7);
        doctors.Count(a => a.Subcategory == "Исследования" && a.SourceUrl!.StartsWith("/media/research/")).Should().Be(8);
        doctors.Count(a => a.Subcategory == "Патенты").Should().Be(2);
        var video = doctors.First(a => a.VideoUrl != null);
        video.Title = "Название от администратора";
        video.IsPublished = false;
        var deletedDocument = doctors.First(a => a.Subcategory == "Исследования");
        db.BlogArticles.Remove(deletedDocument);
        var zalina = reviews.Single(r => r.AuthorName == "Залина");
        await repository.UpdateGroupsAsync(zalina.Id, ["Angirin", "Chaga"]);

        // Admin removals must survive startup; import markers prevent resurrection.
        db.Reviews.Remove(photos[0]);
        // New catalog entries remain editable and deletable through admin after rollout.
        smallPacks[0].Price = 375m;
        db.Products.Remove(smallPacks[1]);
        await db.SaveChangesAsync();
        await DbSeeder.SeedAsync(provider);
        (await db.Reviews.CountAsync()).Should().Be(105);
        (await db.Products.CountAsync()).Should().Be(16);
        (await db.Products.AsNoTracking().SingleAsync(p => p.Id == smallPacks[0].Id)).Price.Should().Be(375m);
        (await db.Products.AnyAsync(p => p.Id == smallPacks[1].Id)).Should().BeFalse();
        var persistedTitles = await db.Products.AsNoTracking().SingleAsync(p => p.Id == renamedProduct.Id, TestContext.Current.CancellationToken);
        persistedTitles.ActionTitle.Should().Be("Полезные свойства");
        persistedTitles.IndicationsTitle.Should().Be("Когда принимать");
        persistedTitles.IngredientsTitle.Should().Be("Компоненты");
        persistedTitles.UsageTitle.Should().Be("Как принимать");
        (await db.BlogArticles.AsNoTracking().SingleAsync(a => a.Id == video.Id)).Title.Should().Be("Название от администратора");
        (await db.BlogArticles.AsNoTracking().SingleAsync(a => a.Id == video.Id)).IsPublished.Should().BeFalse();
        (await db.BlogArticles.AnyAsync(a => a.Slug == deletedDocument.Slug)).Should().BeFalse();
        (await repository.GetApprovedAsync(1)).Should().NotContain(r => r.Id == zalina.Id);
        (await repository.GetApprovedAsync(4)).Should().Contain(r => r.Id == zalina.Id);
    }
}
