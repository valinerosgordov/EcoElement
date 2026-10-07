using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using NSubstitute;

namespace EcoElement.Tests.Infrastructure;

public sealed class PromoCodeReservationTests
{
    [Fact]
    public async Task LastQuota_CannotBeReservedByTwoPreviouslyValidatedCheckouts()
    {
        await using var fixture = await Fixture.CreateAsync();
        await using var otherDb = new AppDbContext(fixture.Options);
        var other = new PromoCodeRepository(otherDb);
        var first = (await fixture.Repository.GetByCodeAsync("LAST"))!;
        var second = (await other.GetByCodeAsync("LAST"))!;
        (await fixture.Repository.TryReserveUsageAsync(first, DateTime.UtcNow)).Should().BeTrue();
        (await other.TryReserveUsageAsync(second, DateTime.UtcNow)).Should().BeFalse();
        (await otherDb.PromoCodes.AsNoTracking().SingleAsync()).UsedCount.Should().Be(1);
    }

    [Theory]
    [InlineData("discount")]
    [InlineData("minimum")]
    [InlineData("inactive")]
    [InlineData("expired")]
    [InlineData("deleted")]
    public async Task ChangedTerms_RejectPreviouslyCalculatedDiscount(string change)
    {
        await using var fixture = await Fixture.CreateAsync();
        var validated = (await fixture.Repository.GetByCodeAsync("LAST"))!;
        await using var adminDb = new AppDbContext(fixture.Options);
        var current = await adminDb.PromoCodes.SingleAsync();
        switch (change)
        {
            case "discount": current.DiscountAmount = 5; break;
            case "minimum": current.MinimumOrderAmount = 2000; break;
            case "inactive": current.IsActive = false; break;
            case "expired": current.EndsAt = DateTime.UtcNow.AddMinutes(-1); break;
            case "deleted": adminDb.Remove(current); break;
        }
        await adminDb.SaveChangesAsync();
        (await fixture.Repository.TryReserveUsageAsync(validated, DateTime.UtcNow)).Should().BeFalse();
    }

    [Fact]
    public async Task StaleAdminEdit_DoesNotOverwriteReservedUsage()
    {
        await using var fixture = await Fixture.CreateAsync();
        var staleAdmin = (await fixture.Repository.GetByCodeAsync("LAST"))!;
        await using var checkoutDb = new AppDbContext(fixture.Options);
        var checkout = new PromoCodeRepository(checkoutDb);
        var validated = (await checkout.GetByCodeAsync("LAST"))!;
        (await checkout.TryReserveUsageAsync(validated, DateTime.UtcNow)).Should().BeTrue();
        staleAdmin.Description = "New description";
        await fixture.Repository.UpdateAsync(staleAdmin);
        staleAdmin.UsedCount.Should().Be(1);
        (await checkoutDb.PromoCodes.AsNoTracking().SingleAsync()).UsedCount.Should().Be(1);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task CheckoutFailure_RollsBackOrderAndReservedUsage(bool guest)
    {
        await using var fixture = await Fixture.CreateAsync();
        var db = fixture.Db;
        var product = new Product { Name = "Test", Slug = "test", Description = "Test", Price = 500, IsAvailable = true };
        var user = new User { Email = "test@example.com", FirstName = "Test", PasswordHash = "hash" };
        db.AddRange(product, user);
        await db.SaveChangesAsync();
        var products = Substitute.For<IProductRepository>();
        products.GetAllIncludingUnavailableAsync(Arg.Any<CancellationToken>()).Returns(new List<Product> { product });
        var orders = Substitute.For<IOrderRepository>();
        async Task<Order> PersistThenFail(Order order, CancellationToken ct)
        {
            db.Orders.Add(order);
            await db.SaveChangesAsync(ct);
            throw new InvalidOperationException("Failure after order persistence");
        }
        orders.AddAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>())
            .Returns(call => PersistThenFail(call.Arg<Order>(), call.Arg<CancellationToken>()));
        var users = Substitute.For<IUserRepository>();
        var service = new OrderService(orders, products, users, Substitute.For<IPaymentRepository>(),
            new BonusService(Substitute.For<IBonusRepository>(), users), new UnitOfWork(db), new PromoCodeService(fixture.Repository));
        Func<Task> action = async () =>
        {
            if (guest)
                await service.CreateGuestAsync(new CreateGuestOrderDto { Name = "Test", Phone = "79991234567", ShippingAddress = "Test", PromoCode = "LAST", AgreeOffer = true, AgreePersonalData = true, Items = [new() { ProductId = product.Id, Quantity = 1 }] });
            else
                await service.CreateAsync(user.Id, new CreateOrderDto { Phone = "79991234567", ShippingAddress = "Test", PromoCode = "LAST", AgreeOffer = true, AgreePersonalData = true, Items = [new() { ProductId = product.Id, Quantity = 1 }] });
        };
        await action.Should().ThrowAsync<InvalidOperationException>();
        await using var verification = new AppDbContext(fixture.Options);
        (await verification.Orders.CountAsync()).Should().Be(0);
        (await verification.PromoCodes.SingleAsync()).UsedCount.Should().Be(0);
    }

    private sealed class Fixture(SqliteConnection connection, AppDbContext db, DbContextOptions<AppDbContext> options) : IAsyncDisposable
    {
        public AppDbContext Db => db;
        public DbContextOptions<AppDbContext> Options => options;
        public PromoCodeRepository Repository { get; } = new(db);
        public static async Task<Fixture> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
            var db = new AppDbContext(options);
            await db.Database.EnsureCreatedAsync();
            db.PromoCodes.Add(new PromoCode { Code = "LAST", DiscountAmount = 50, UsageLimit = 1 });
            await db.SaveChangesAsync();
            db.ChangeTracker.Clear();
            return new Fixture(connection, db, options);
        }
        public async ValueTask DisposeAsync() { await db.DisposeAsync(); await connection.DisposeAsync(); }
    }
}
