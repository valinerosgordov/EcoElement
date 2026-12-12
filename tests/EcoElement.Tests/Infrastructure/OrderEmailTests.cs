using System.Net.Mail;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Email;
using EcoElement.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EcoElement.Tests.Infrastructure;

public sealed class OrderEmailTests
{
    [Fact]
    public void ReadinessRequiresPasswordAndStartTlsPort()
    {
        new SmtpOptions().IsReady.Should().BeFalse();
        new SmtpOptions { Password = "local-test" }.IsReady.Should().BeTrue();
        new SmtpOptions { Password = "local-test", Port = 465 }.IsReady.Should().BeFalse();
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("Name <person@example.com>")]
    [InlineData("a@example.com\r\nBcc:b@example.com")]
    public void RejectsInvalidRecipient(string address) => EmailRecipients.TryNormalize([address], out _).Should().BeFalse();

    [Fact]
    public void NormalizesAndDeduplicatesRecipients()
    {
        EmailRecipients.TryNormalize([" One@Example.com ", "one@example.com"], out var addresses).Should().BeTrue();
        addresses.Should().Equal("one@example.com");
    }

    [Fact]
    public async Task SchemaIsIdempotentAndDisabledByDefault()
    {
        await using var f = await Fixture.CreateAsync();
        await DbSeeder.EnsureEmailSchemaAsync(f.Db);
        var settings = await f.Db.EmailNotificationSettings.SingleAsync();
        settings.Enabled.Should().BeFalse();
        settings.ActivationUtc.Should().BeNull();
        var service = new EmailSettingsService(f.Db, Options.Create(new SmtpOptions()));
        (await service.UpdateAsync(new(true, ["ecoelement@inbox.ru"]))).IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task QueuesBothEventsOncePerRecipientAndExcludesHistory()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        var historic = new Order { CreatedAt = DateTime.UtcNow.AddDays(-2) };
        var fresh = new Order { CreatedAt = DateTime.UtcNow };
        f.Db.Orders.AddRange(historic, fresh);
        f.Db.Payments.Add(new Payment { Order = fresh, Status = PaymentStatus.Succeeded, PaidAt = DateTime.UtcNow });
        await f.Db.SaveChangesAsync();
        await f.Dispatcher.RunOnceAsync();
        await f.Dispatcher.RunOnceAsync();
        var rows = await f.Db.OrderEmailDeliveries.ToListAsync();
        rows.Should().HaveCount(4).And.OnlyContain(d => d.OrderId == fresh.Id && d.Status == "Sent");
        rows.Select(d => d.EventType).Distinct().Should().BeEquivalentTo(["Created", "Paid"]);
        f.Sender.Sent.Should().HaveCount(4);
    }

    [Fact]
    public async Task AddingRecipientPreservesExistingUnqueuedEventsWithoutBackfillingNewAddress()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        f.Db.Orders.Add(new Order { CreatedAt = DateTime.UtcNow.AddSeconds(-20) });
        await f.Db.SaveChangesAsync();
        var service = new EmailSettingsService(f.Db, Options.Create(new SmtpOptions { Password = "test" }));
        (await service.UpdateAsync(new(true, ["one@example.com", "two@example.com", "new@example.com"]))).IsSuccess.Should().BeTrue();
        await f.Dispatcher.RunOnceAsync();
        var rows = await f.Db.OrderEmailDeliveries.ToListAsync();
        rows.Should().HaveCount(2).And.OnlyContain(d => d.Recipient != "new@example.com");
    }

    [Fact]
    public async Task ANewPaymentForAnOldOrderSendsOnlyPaidNotification()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        var order = new Order { CreatedAt = DateTime.UtcNow.AddDays(-2) };
        f.Db.Payments.Add(new Payment { Order = order, Status = PaymentStatus.Succeeded, PaidAt = DateTime.UtcNow });
        await f.Db.SaveChangesAsync();
        await f.Dispatcher.RunOnceAsync();
        var rows = await f.Db.OrderEmailDeliveries.ToListAsync();
        rows.Should().HaveCount(2).And.OnlyContain(d => d.EventType == "Paid" && d.Status == "Sent");
    }

    [Fact]
    public async Task ActiveLeaseIsNotSentAndExpiredLeaseIsRecovered()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        var order = new Order { CreatedAt = DateTime.UtcNow.AddDays(-2) };
        f.Db.Orders.Add(order);
        await f.Db.SaveChangesAsync();
        f.Db.OrderEmailDeliveries.Add(new OrderEmailDelivery { OrderId = order.Id, Recipient = "one@example.com", Status = "Sending", Attempts = 1, LeaseToken = "old", LeaseUntil = DateTime.UtcNow.AddMinutes(1) });
        await f.Db.SaveChangesAsync();
        await f.Dispatcher.RunOnceAsync();
        f.Sender.Calls.Should().Be(0);
        await f.Db.OrderEmailDeliveries.ExecuteUpdateAsync(s => s.SetProperty(d => d.LeaseUntil, DateTime.UtcNow.AddMinutes(-1)));
        await f.Dispatcher.RunOnceAsync();
        var row = await f.Db.OrderEmailDeliveries.AsNoTracking().SingleAsync();
        row.Status.Should().Be("Sent");
        row.Attempts.Should().Be(2);
        f.Sender.Calls.Should().Be(1);
    }

    [Fact]
    public async Task FailuresAreBoundedAndDoNotPersistProviderSecrets()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        f.Db.Orders.Add(new Order());
        await f.Db.SaveChangesAsync();
        f.Sender.Fail = true;
        for (var attempt = 0; attempt < 6; attempt++)
        {
            await f.Dispatcher.RunOnceAsync();
            await f.Db.OrderEmailDeliveries.ExecuteUpdateAsync(s => s.SetProperty(d => d.NextAttemptAt, DateTime.UtcNow.AddMinutes(-1)));
        }
        var rows = await f.Db.OrderEmailDeliveries.AsNoTracking().ToListAsync();
        rows.Should().OnlyContain(d => d.Status == "Failed" && d.Attempts == 5 && !d.LastError!.Contains("secret-password"));
        f.Sender.Calls.Should().Be(10);
    }

    [Fact]
    public async Task NoPasswordPreventsQueueAndSending()
    {
        await using var f = await Fixture.CreateAsync();
        await f.EnableAsync();
        f.Db.Orders.Add(new Order());
        await f.Db.SaveChangesAsync();
        await new OrderEmailDispatcher(f.Db, f.Sender, Options.Create(new SmtpOptions())).RunOnceAsync();
        (await f.Db.OrderEmailDeliveries.CountAsync()).Should().Be(0);
        f.Sender.Calls.Should().Be(0);
    }

    [Fact]
    public void BodyIncludesMoscowDatePricesAndDeliverySnapshot()
    {
        var order = new Order { Id = 12, CreatedAt = new DateTime(2026, 10, 5, 21, 30, 0, DateTimeKind.Utc), GuestName = "Покупатель", GuestEmail = "a@example.com", Phone = "+79991234567",
            TotalAmount = 1250, DeliveryCost = 300, DiscountAmount = 50, PromoCode = "PROMO", Items = [new OrderItem { ProductId = 3, Quantity = 2, UnitPrice = 500 }],
            Delivery = new OrderDelivery { DeliveryMode = 3, Address = "Москва", ShipmentPoint = "MSK1", PointCode = "MSK2", TariffCode = 137 } };
        var body = OrderEmailContent.Body(order, "Created");
        body.Should().Contain("06.10.2026 00:30").And.Contain("Склад — дверь").And.NotContain("MSK2").And.Contain("MSK1").And.Contain("PROMO").And.Contain("2 шт.").And.Contain("a@example.com").And.Contain("не подтверждает оплату");
    }

    private sealed class Sender : IOrderEmailSender
    {
        public bool Fail { get; set; }
        public int Calls { get; private set; }
        public List<OrderEmailDelivery> Sent { get; } = [];
        public Task SendAsync(OrderEmailDelivery delivery, CancellationToken ct)
        {
            Calls++;
            if (Fail) throw new SmtpException("secret-password");
            Sent.Add(delivery);
            return Task.CompletedTask;
        }
    }

    private sealed class Fixture(SqliteConnection connection, AppDbContext db) : IAsyncDisposable
    {
        public AppDbContext Db { get; } = db;
        public Sender Sender { get; } = new();
        public OrderEmailDispatcher Dispatcher => new(Db, Sender, Options.Create(new SmtpOptions { Password = "test" }));
        public static async Task<Fixture> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options);
            await db.Database.EnsureCreatedAsync();
            await DbSeeder.EnsureEmailSchemaAsync(db);
            return new Fixture(connection, db);
        }
        public Task<int> EnableAsync() => Db.EmailNotificationSettings.ExecuteUpdateAsync(s => s.SetProperty(x => x.Enabled, true)
            .SetProperty(x => x.ActivationUtc, DateTime.UtcNow.AddMinutes(-1)).SetProperty(x => x.RecipientsJson, "[\"one@example.com\",\"two@example.com\"]"));
        public async ValueTask DisposeAsync() { await Db.DisposeAsync(); await connection.DisposeAsync(); }
    }
}
