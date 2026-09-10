using EcoElement.Api;
using EcoElement.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace EcoElement.Tests.Infrastructure;

public sealed class DbHealthCheckTests
{
    [Theory]
    [InlineData(false, true, HealthStatus.Unhealthy)]
    [InlineData(true, false, HealthStatus.Unhealthy)]
    [InlineData(true, true, HealthStatus.Healthy)]
    public async Task CheckHealthAsync_RequiresCompletedBootstrapAndUsableSchema(
        bool completed, bool hasSchema, HealthStatus expected)
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options);
        if (hasSchema)
            await db.Database.EnsureCreatedAsync();
        var initialization = new DatabaseInitializationState();
        if (completed)
            initialization.MarkCompleted();

        var result = await new DbHealthCheck(db, initialization).CheckHealthAsync(new HealthCheckContext());

        result.Status.Should().Be(expected);
    }
}
