using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Api.Endpoints;

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        // Dashboard
        group.MapGet("/dashboard", async (OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.GetDashboardAsync(ct);
            return result.Match(
                dashboard => Results.Ok(dashboard),
                error => Results.BadRequest(new { error }));
        });

        // Orders management
        group.MapGet("/orders", async (OrderStatus? status, OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.GetAllAsync(status, ct);
            return result.Match(
                orders => Results.Ok(orders),
                error => Results.BadRequest(new { error }));
        });

        group.MapPut("/orders/{id:int}/status", async (int id, UpdateOrderStatusDto dto, OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.UpdateStatusAsync(id, dto.Status, ct);
            return result.Match(
                order => Results.Ok(order),
                error => Results.NotFound(new { error }));
        });

        // Products management (CRUD) — unfiltered, admin sees all including unavailable
        group.MapGet("/products", async (IProductRepository repo, CancellationToken ct) =>
        {
            var products = await repo.GetAllIncludingUnavailableAsync(ct);
            return Results.Ok(products);
        });

        group.MapPost("/products", async (AdminCreateProductDto dto, IProductRepository repo, CancellationToken ct) =>
        {
            var product = new Product
            {
                Name = dto.Name,
                Slug = dto.Slug,
                ShortDescription = dto.ShortDescription,
                Description = dto.Description,
                Category = dto.Category,
                ActionDescription = dto.ActionDescription,
                Indications = dto.Indications,
                Ingredients = dto.Ingredients,
                UsageInstructions = dto.UsageInstructions,
                ImageUrls = dto.ImageUrls ?? [],
                Price = dto.Price,
                IsAvailable = dto.IsAvailable,
                SortOrder = dto.SortOrder,
            };

            await repo.AddAsync(product, ct);
            return Results.Created($"/api/products/{product.Slug}", product);
        });

        group.MapPut("/products/{id:int}", async (int id, AdminCreateProductDto dto, IProductRepository repo, CancellationToken ct) =>
        {
            var product = await repo.GetByIdAsync(id, ct);
            if (product is null)
                return Results.NotFound(new { error = "Продукт не найден" });

            product.Name = dto.Name;
            product.Slug = dto.Slug;
            product.ShortDescription = dto.ShortDescription;
            product.Description = dto.Description;
            product.Category = dto.Category;
            product.ActionDescription = dto.ActionDescription;
            product.Indications = dto.Indications;
            product.Ingredients = dto.Ingredients;
            product.UsageInstructions = dto.UsageInstructions;
            product.ImageUrls = dto.ImageUrls ?? [];
            product.Price = dto.Price;
            product.IsAvailable = dto.IsAvailable;
            product.SortOrder = dto.SortOrder;

            await repo.UpdateAsync(product, ct);
            return Results.Ok(product);
        });

        group.MapDelete("/products/{id:int}", async (int id, IProductRepository repo, CancellationToken ct) =>
        {
            var product = await repo.GetByIdAsync(id, ct);
            if (product is null)
                return Results.NotFound(new { error = "Продукт не найден" });

            await repo.DeleteAsync(id, ct);
            return Results.NoContent();
        });

        // Reviews management
        group.MapGet("/reviews", async (ReviewService reviewService, CancellationToken ct) =>
        {
            var result = await reviewService.GetAllAsync(ct);
            return result.Match(
                reviews => Results.Ok(reviews),
                error => Results.BadRequest(new { error }));
        });

        group.MapPut("/reviews/{id:int}/approve", async (int id, IReviewRepository repo, CancellationToken ct) =>
        {
            await repo.ApproveAsync(id, ct);
            return Results.Ok();
        });

        group.MapDelete("/reviews/{id:int}", async (int id, IReviewRepository repo, CancellationToken ct) =>
        {
            await repo.DeleteAsync(id, ct);
            return Results.NoContent();
        });

        // Users management
        group.MapGet("/users", async (IUserRepository repo, CancellationToken ct) =>
        {
            var users = await repo.GetAllAsync(ct);
            return Results.Ok(users.Select(AuthService.MapToDto));
        });
    }
}