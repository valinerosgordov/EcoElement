using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Tests.Infrastructure;

public sealed class BonusRepositoryTests
{
    [Fact]
    public async Task BalanceChanges_RefreshUsersLoadedBeforeTransaction()
    {
        var ct = TestContext.Current.CancellationToken;
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync(ct);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
        await using var first = new AppDbContext(options);
        await first.Database.EnsureCreatedAsync(ct);
        var user = Build.User(bonusBalance: 100m);
        first.Users.Add(user);
        await first.SaveChangesAsync(ct);
        await using var second = new AppDbContext(options);
        await second.Users.SingleAsync(ct); // Both contexts have balance 100 before the writes.
        await using (var transaction = await first.Database.BeginTransactionAsync(ct))
        {
            await new BonusRepository(first).AdjustUserBalanceAsync(user.Id, 50m, ct);
            await transaction.CommitAsync(ct);
        }
        await using (var transaction = await second.Database.BeginTransactionAsync(ct))
        {
            await new BonusRepository(second).AdjustUserBalanceAsync(user.Id, 30m, ct);
            await transaction.CommitAsync(ct);
        }
        (await first.Users.AsNoTracking().SingleAsync(ct)).BonusBalance.Should().Be(180m);
        await using (var transaction = await first.Database.BeginTransactionAsync(ct))
        {
            (await new BonusRepository(first).TrySpendBalanceAsync(user.Id, 140m, ct)).Should().BeTrue();
            await transaction.CommitAsync(ct);
        }
        await using (var transaction = await second.Database.BeginTransactionAsync(ct))
        {
            (await new BonusRepository(second).TrySpendBalanceAsync(user.Id, 50m, ct)).Should().BeFalse();
            await transaction.CommitAsync(ct);
        }
        (await first.Users.AsNoTracking().SingleAsync(ct)).BonusBalance.Should().Be(40m);
    }
}
