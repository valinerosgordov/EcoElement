using EcoElement.Infrastructure.Persistence;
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
    public async Task SeedAsync_EmptyDatabase_ImportsReviewsAfterProductsAndRemainsIdempotent()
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

        await DbSeeder.SeedAsync(provider);

        using var scope = provider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        (await db.Products.CountAsync()).Should().Be(14);
        var reviews = await db.Reviews.Include(review => review.Product).ToListAsync();
        reviews.Should().HaveCount(106);
        reviews.Where(review => review.ProductId.HasValue).Should().OnlyContain(review => review.Product != null);
        var photos = reviews.Where(review => review.ImageUrls is { Count: > 0 }).ToList();
        photos.Should().HaveCount(10);
        photos.Single(review => review.AuthorName == "Андрей Рощин").Product!.Slug.Should().Be("gel-balzam");

        // Admin removals must survive startup; import markers prevent resurrection.
        db.Reviews.Remove(photos[0]);
        await db.SaveChangesAsync();
        await DbSeeder.SeedAsync(provider);
        (await db.Reviews.CountAsync()).Should().Be(105);
        (await db.Products.CountAsync()).Should().Be(14);
    }
}
