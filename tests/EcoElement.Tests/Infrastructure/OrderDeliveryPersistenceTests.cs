using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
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

public sealed class OrderDeliveryPersistenceTests
{
    [Fact]
    public async Task SeedAsync_UpgradesExistingSchemaIdempotently_WithoutQueuingHistoricalPaidOrders()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync(ct);
        var environment = Substitute.For<IHostEnvironment>();
        environment.EnvironmentName.Returns(Environments.Development);
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(new ConfigurationBuilder().Build());
        services.AddSingleton(environment);
        services.AddDbContext<AppDbContext>(options => options.UseSqlite(connection));
        await using var provider = services.BuildServiceProvider();

        int historicalOrderId;
        await using (var oldScope = provider.CreateAsyncScope())
        {
            var oldDb = oldScope.ServiceProvider.GetRequiredService<AppDbContext>();
            await oldDb.Database.EnsureCreatedAsync(ct);
            var historicalOrder = new Order { Status = OrderStatus.Confirmed, TotalAmount = 1200m };
            oldDb.Payments.Add(new Payment
            {
                Order = historicalOrder,
                GatewayPaymentId = "historical-paid-order",
                Status = PaymentStatus.Succeeded,
                Amount = 1200m,
            });
            await oldDb.SaveChangesAsync(ct);
            historicalOrderId = historicalOrder.Id;
            // Reproduce the immediately preceding production schema: Orders and Payments exist,
            // but there is no table or index for the newly introduced delivery state.
            await oldDb.Database.ExecuteSqlRawAsync("DROP TABLE \"OrderDeliveries\"", ct);
        }

        await DbSeeder.SeedAsync(provider);
        await DbSeeder.SeedAsync(provider);

        await using var scope = provider.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        (await db.OrderDeliveries.CountAsync(ct)).Should().Be(0);
        (await db.Orders.Include(o => o.Delivery).SingleAsync(o => o.Id == historicalOrderId, ct))
            .Delivery.Should().BeNull();
        (await db.Payments.SingleAsync(p => p.OrderId == historicalOrderId, ct)).Status.Should().Be(PaymentStatus.Succeeded);

        await using var indexCommand = connection.CreateCommand();
        indexCommand.CommandText = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'index' AND name = 'IX_OrderDeliveries_Status_NextAttemptAt' AND tbl_name = 'OrderDeliveries'";
        ((long)(await indexCommand.ExecuteScalarAsync(ct))!).Should().Be(1);

        var newOrder = new Order
        {
            Delivery = new OrderDelivery
            {
                TariffCode = 136,
                DeliveryMode = 4,
                CityCode = 44,
                PointCode = "MSK600",
                Address = "Москва, ул. Фортунатовская, 33/44",
                ShipmentPoint = "MSK600",
                WeightGrams = 1000,
                LengthCm = 10,
                WidthCm = 10,
                HeightCm = 10,
                Cost = 315.50m,
            },
        };
        db.Orders.Add(newOrder);
        await db.SaveChangesAsync(ct);
        db.ChangeTracker.Clear();
        var saved = await db.OrderDeliveries.SingleAsync(d => d.OrderId == newOrder.Id, ct);
        saved.Should().BeEquivalentTo(newOrder.Delivery, options => options.Excluding(d => d.Order));
        (await db.OrderDeliveries.AnyAsync(d => d.OrderId == historicalOrderId, ct)).Should().BeFalse();
    }

    [Fact]
    public async Task UpdateAsync_OrderWithStaleTrackedDelivery_DoesNotOverwriteDispatcherChanges()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=True");
        await connection.OpenAsync(ct);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
        int orderId;
        await using (var setup = new AppDbContext(options))
        {
            await setup.Database.EnsureCreatedAsync(ct);
            var order = new Order { Delivery = new OrderDelivery() };
            setup.Orders.Add(order);
            await setup.SaveChangesAsync(ct);
            orderId = order.Id;
        }

        await using var requestDb = new AppDbContext(options);
        var repository = new OrderRepository(requestDb);
        var staleOrder = await repository.GetByIdAsync(orderId, ct);
        staleOrder.Should().NotBeNull();
        staleOrder!.Delivery!.Status.Should().Be(DeliverySubmissionStatus.AwaitingPayment);

        const string frozenRequest = "{\"number\":\"eco-frozen-request\"}";
        await using (var dispatcherDb = new AppDbContext(options))
        {
            await dispatcherDb.OrderDeliveries.Where(d => d.OrderId == orderId).ExecuteUpdateAsync(s => s
                .SetProperty(d => d.Status, DeliverySubmissionStatus.Created)
                .SetProperty(d => d.TrackingNumber, "123456789")
                .SetProperty(d => d.RequestJson, frozenRequest), ct);
        }

        staleOrder.Delivery.Status.Should().Be(DeliverySubmissionStatus.AwaitingPayment);
        staleOrder.Status = OrderStatus.Processing;
        await repository.UpdateAsync(staleOrder, ct);

        await using var verificationDb = new AppDbContext(options);
        var saved = await verificationDb.Orders.Include(o => o.Delivery).SingleAsync(o => o.Id == orderId, ct);
        saved.Status.Should().Be(OrderStatus.Processing);
        saved.Delivery!.Status.Should().Be(DeliverySubmissionStatus.Created);
        saved.Delivery.TrackingNumber.Should().Be("123456789");
        saved.Delivery.RequestJson.Should().Be(frozenRequest);
    }
}
