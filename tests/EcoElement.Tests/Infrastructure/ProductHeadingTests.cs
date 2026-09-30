using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using EcoElement.Api.Endpoints;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using NSubstitute;

namespace EcoElement.Tests.Infrastructure;

public sealed class ProductHeadingTests
{
    [Fact]
    public async Task AdminCreateAndUpdate_PersistHeadings_ExposePublicly_AndPreserveOmittedValues()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        builder.Services.AddScoped<IProductRepository, ProductRepository>();
        builder.Services.AddScoped<ProductService>();
        // These routes share the admin group; their service registrations enable parameter binding.
        builder.Services.AddScoped<OrderService>();
        builder.Services.AddScoped<ReviewService>();
        builder.Services.AddScoped<AudienceService>();
        builder.Services.AddSingleton(Substitute.For<IReviewRepository>());
        builder.Services.AddSingleton(Substitute.For<IUserRepository>());
        builder.Services.AddAuthorization(options => options.AddPolicy("Admin", policy => policy.RequireAssertion(_ => true)));
        await using var app = builder.Build();
        using (var scope = app.Services.CreateScope())
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreatedAsync(ct);
        app.UseAuthorization();
        app.MapAdminEndpoints();
        app.MapProductEndpoints();
        await app.StartAsync(ct);
        using var client = app.GetTestClient();
        var input = new AdminCreateProductDto
        {
            Name = "Товар с настраиваемыми разделами",
            Slug = "editable-headings",
            Description = "Описание",
            ActionDescription = "Действие товара",
            Indications = "Показания товара",
            Ingredients = "Состав товара",
            UsageInstructions = "Инструкция товара",
            ActionTitle = "  Свойства  ",
            IndicationsTitle = "Рекомендации",
            IngredientsTitle = "Компоненты",
            UsageTitle = "Как применять",
        };

        var createdResponse = await client.PostAsJsonAsync("/api/admin/products", input, ct);
        createdResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = (await createdResponse.Content.ReadFromJsonAsync<Product>(ct))!;
        created.ActionTitle.Should().Be("Свойства");
        await AssertPublicHeadingsAsync("Свойства", "Рекомендации", "Компоненты", "Как применять");

        var updatedInput = input with
        {
            ActionTitle = "Новое действие",
            IndicationsTitle = "Новые показания",
            IngredientsTitle = "Новый состав",
            UsageTitle = "Новая инструкция",
        };
        (await client.PutAsJsonAsync($"/api/admin/products/{created.Id}", updatedInput, ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        await AssertPublicHeadingsAsync("Новое действие", "Новые показания", "Новый состав", "Новая инструкция");
        var adminProduct = (await client.GetFromJsonAsync<List<Product>>("/api/admin/products", ct))!.Single();
        adminProduct.ActionTitle.Should().Be("Новое действие");
        adminProduct.IndicationsTitle.Should().Be("Новые показания");
        adminProduct.IngredientsTitle.Should().Be("Новый состав");
        adminProduct.UsageTitle.Should().Be("Новая инструкция");

        // A pre-feature client must not erase headings when saving unrelated fields.
        var legacyInput = new JsonObject
        {
            ["name"] = input.Name, ["slug"] = input.Slug, ["description"] = "Изменено старым клиентом",
            ["actionTitle"] = null,
        };
        (await client.PutAsJsonAsync($"/api/admin/products/{created.Id}", legacyInput, ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        await AssertPublicHeadingsAsync("Новое действие", "Новые показания", "Новый состав", "Новая инструкция");

        var resetInput = updatedInput with { ActionTitle = "", IndicationsTitle = " ", IngredientsTitle = "", UsageTitle = "\t" };
        (await client.PutAsJsonAsync($"/api/admin/products/{created.Id}", resetInput, ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        await AssertPublicHeadingsAsync(null, null, null, null);
        using var persistedScope = app.Services.CreateScope();
        var persisted = await persistedScope.ServiceProvider.GetRequiredService<AppDbContext>().Products.SingleAsync(ct);
        persisted.ActionTitle.Should().BeNull();
        persisted.IndicationsTitle.Should().BeNull();
        persisted.IngredientsTitle.Should().BeNull();
        persisted.UsageTitle.Should().BeNull();
        persisted.ActionDescription.Should().Be(input.ActionDescription);
        persisted.Indications.Should().Be(input.Indications);
        persisted.Ingredients.Should().Be(input.Ingredients);
        persisted.UsageInstructions.Should().Be(input.UsageInstructions);

        async Task AssertPublicHeadingsAsync(string? action, string? indications, string? ingredients, string? usage)
        {
            var product = (await client.GetFromJsonAsync<ProductDto>($"/api/products/{input.Slug}", ct))!;
            product.ActionTitle.Should().Be(action);
            product.IndicationsTitle.Should().Be(indications);
            product.IngredientsTitle.Should().Be(ingredients);
            product.UsageTitle.Should().Be(usage);
        }
    }
}
