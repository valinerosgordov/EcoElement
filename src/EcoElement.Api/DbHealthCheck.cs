using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace EcoElement.Api;

/// <summary>Reports the app as unhealthy when the database cannot be reached,
/// so /health stops returning a blind 200 while the datastore is down.</summary>
public sealed class DbHealthCheck(AppDbContext db, DatabaseInitializationState initialization) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        if (!initialization.IsCompleted)
            return HealthCheckResult.Unhealthy("Database initialization failed or has not completed");

        try
        {
            // CanConnect alone also succeeds for an empty SQLite file. Query a
            // required table so replacing/removing the initialized DB is detected.
            await db.Products.AnyAsync(cancellationToken);
            return HealthCheckResult.Healthy();
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Database check failed", ex);
        }
    }
}
