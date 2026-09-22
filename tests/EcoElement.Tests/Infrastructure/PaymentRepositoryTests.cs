using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Tests.Infrastructure;

public sealed class PaymentRepositoryTests
{
    [Fact]
    public async Task AttemptReservation_IsSharedAndLateResponsesCannotUndoSuccess()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
        await using var db = new AppDbContext(options);
        await db.Database.EnsureCreatedAsync(ct);
        var order = new Order { TotalAmount = 350m };
        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);
        var repository = new PaymentRepository(db);
        var first = await repository.GetOrAddAttemptAsync(new Payment
        {
            OrderId = order.Id, GatewayPaymentId = "attempt:key", IdempotenceKey = "key", RequestJson = "frozen", Amount = 350m,
        }, ct);
        await using var secondDb = new AppDbContext(options);
        var other = new PaymentRepository(secondDb);
        var second = await other.GetOrAddAttemptAsync(new Payment
        {
            OrderId = order.Id, GatewayPaymentId = "attempt:key", IdempotenceKey = "key", RequestJson = "must-not-replace", Amount = 999m,
        }, ct);
        second.Id.Should().Be(first.Id);
        second.RequestJson.Should().Be("frozen");
        first.Status = PaymentStatus.Succeeded;
        first.GatewayPaymentId = "remote-id";
        first.PaidAt = DateTime.UtcNow;
        await repository.UpdateAsync(first, ct);
        second.Status = PaymentStatus.Pending;
        second.GatewayPaymentId = "remote-id";
        await other.UpdateAsync(second, ct);
        var saved = await db.Payments.AsNoTracking().SingleAsync(ct);
        saved.Status.Should().Be(PaymentStatus.Succeeded);
        saved.PaidAt.Should().NotBeNull();
    }
}
