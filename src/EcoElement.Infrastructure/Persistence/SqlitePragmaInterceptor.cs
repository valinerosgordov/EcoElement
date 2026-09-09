using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace EcoElement.Infrastructure.Persistence;

/// <summary>
/// Applies SQLite PRAGMAs on every opened connection: WAL journaling (concurrent readers
/// while a writer holds the lock) and a busy_timeout so a concurrent writer waits instead
/// of failing immediately with SQLITE_BUSY (which surfaced as 500s during parallel checkout).
/// </summary>
public sealed class SqlitePragmaInterceptor : DbConnectionInterceptor
{
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
        => ApplyPragmas(connection);

    public override async Task ConnectionOpenedAsync(
        DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = PragmaSql;
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static void ApplyPragmas(DbConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = PragmaSql;
        command.ExecuteNonQuery();
    }

    private const string PragmaSql =
        "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;";
}
