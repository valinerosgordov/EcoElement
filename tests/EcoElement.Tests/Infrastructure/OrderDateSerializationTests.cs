using System.Text.Json;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using NSubstitute;

namespace EcoElement.Tests.Infrastructure;

public sealed class OrderDateSerializationTests
{
    [Theory]
    [InlineData("account")]
    [InlineData("admin-list")]
    [InlineData("admin-detail")]
    [InlineData("dashboard")]
    [InlineData("status-update")]
    public async Task SqliteRoundTrip_ReturnsUtcOrderDateInEveryResponse(string response)
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
        var createdAt = new DateTime(2026, 10, 7, 10, 37, 56, DateTimeKind.Utc).AddTicks(2602312);
        int orderId;
        int userId;
        await using (var seed = new AppDbContext(options))
        {
            await seed.Database.EnsureCreatedAsync(ct);
            var user = new User { Email = "date@example.com", FirstName = "Test", PasswordHash = "hash" };
            var order = new Order { User = user, CreatedAt = createdAt };
            seed.Orders.Add(order);
            await seed.SaveChangesAsync(ct);
            orderId = order.Id;
            userId = user.Id;
        }
        await using var db = new AppDbContext(options);
        (await db.Orders.AsNoTracking().SingleAsync(ct)).CreatedAt.Kind.Should().Be(DateTimeKind.Unspecified);
        var products = Substitute.For<IProductRepository>();
        products.GetAllIncludingUnavailableAsync(ct).Returns(new List<Product>());
        var users = Substitute.For<IUserRepository>();
        users.GetAllAsync(ct).Returns(new List<User>());
        var service = new OrderService(new OrderRepository(db), products, users, new PaymentRepository(db),
            new BonusService(Substitute.For<IBonusRepository>(), users), new UnitOfWork(db));
        DateTime actual;
        object dto;
        switch (response)
        {
            case "account":
                var account = (await service.GetByUserAsync(userId, ct)).Value!.Single();
                actual = account.CreatedAt; dto = account; break;
            case "admin-list":
                var list = (await service.GetAllAsync(ct: ct)).Value!.Single();
                actual = list.CreatedAt; dto = list; break;
            case "admin-detail":
                var detail = (await service.GetByIdAsync(orderId, ct)).Value!;
                actual = detail.CreatedAt; dto = detail; break;
            case "dashboard":
                var dashboard = (await service.GetDashboardAsync(ct)).Value!.RecentOrders.Single();
                actual = dashboard.CreatedAt; dto = dashboard; break;
            default:
                var updated = (await service.UpdateStatusAsync(orderId, OrderStatus.Confirmed, ct)).Value!;
                actual = updated.CreatedAt; dto = updated; break;
        }
        actual.Kind.Should().Be(DateTimeKind.Utc);
        actual.Should().Be(createdAt);
        using var json = JsonDocument.Parse(JsonSerializer.Serialize(dto, new JsonSerializerOptions(JsonSerializerDefaults.Web)));
        json.RootElement.GetProperty("createdAt").GetString().Should().Be("2026-10-07T10:37:56.2602312Z");
    }
}
