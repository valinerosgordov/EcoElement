using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Tests.Infrastructure;

public sealed class ProductRepositoryTests
{
    [Theory]
    [InlineData(OrderStatus.Pending)]
    [InlineData(OrderStatus.Confirmed)]
    [InlineData(OrderStatus.Processing)]
    [InlineData(OrderStatus.Shipped)]
    [InlineData(OrderStatus.Delivered)]
    [InlineData(OrderStatus.Cancelled)]
    public async Task DeleteAsync_OrderedProduct_PreservesProductAndOrderHistory(OrderStatus status)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync();
        await using var db = CreateContext(connection);
        await db.Database.EnsureCreatedAsync();
        var product = CreateProduct("ordered-product");
        var order = new Order
        {
            Status = status,
            TotalAmount = 1500m,
            Items = [new OrderItem { Product = product, Quantity = 2, UnitPrice = 750m }],
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        var result = await new ProductRepository(db).DeleteAsync(product.Id);

        result.Should().Be(ProductDeletionResult.HasOrders);
        var savedProduct = await db.Products.SingleAsync();
        savedProduct.Id.Should().Be(product.Id);
        savedProduct.IsAvailable.Should().BeTrue();
        var savedOrder = await db.Orders.Include(item => item.Items).SingleAsync();
        savedOrder.Id.Should().Be(order.Id);
        savedOrder.Status.Should().Be(status);
        savedOrder.TotalAmount.Should().Be(1500m);
        savedOrder.Items.Should().ContainSingle()
            .Which.Should().BeEquivalentTo(new
            {
                ProductId = product.Id,
                Quantity = 2,
                UnitPrice = 750m,
            });
    }

    [Fact]
    public async Task DeleteAsync_ProductWithoutOrders_DeletesProductAndPreservesReviews()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync();
        await using var db = CreateContext(connection);
        await db.Database.EnsureCreatedAsync();
        var product = CreateProduct("product-to-delete");
        var orderedProduct = CreateProduct("ordered-product");
        db.Orders.Add(new Order
        {
            Items = [new OrderItem { Product = orderedProduct, Quantity = 1, UnitPrice = 750m }],
        });
        db.Reviews.Add(new Review
        {
            AuthorName = "Покупатель",
            Text = "Отзыв с фотографией",
            ImageUrls = ["/reviews/photo.jpg"],
            Product = product,
        });
        db.AudienceProducts.Add(new AudienceProduct { AudienceKey = "families", Product = product });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        var result = await new ProductRepository(db).DeleteAsync(product.Id);

        result.Should().Be(ProductDeletionResult.Deleted);
        (await db.Products.SingleAsync()).Id.Should().Be(orderedProduct.Id);
        (await db.OrderItems.SingleAsync()).ProductId.Should().Be(orderedProduct.Id);
        var review = await db.Reviews.SingleAsync();
        review.ProductId.Should().BeNull();
        review.Text.Should().Be("Отзыв с фотографией");
        review.ImageUrls.Should().ContainSingle().Which.Should().Be("/reviews/photo.jpg");
        (await db.AudienceProducts.CountAsync()).Should().Be(0);
    }

    [Fact]
    public async Task DeleteAsync_MissingProduct_ReturnsNotFound()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync();
        await using var db = CreateContext(connection);
        await db.Database.EnsureCreatedAsync();

        var result = await new ProductRepository(db).DeleteAsync(123);

        result.Should().Be(ProductDeletionResult.NotFound);
    }

    private static AppDbContext CreateContext(SqliteConnection connection) =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options);

    private static Product CreateProduct(string slug) => new()
    {
        Name = "Товар",
        Slug = slug,
        Description = "Описание товара",
        Price = 750m,
        IsAvailable = true,
    };
}
