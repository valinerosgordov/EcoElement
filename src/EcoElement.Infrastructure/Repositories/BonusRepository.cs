using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class BonusRepository(AppDbContext db) : IBonusRepository
{
    public Task<List<BonusTransaction>> GetByUserAsync(int userId, int limit = 50, CancellationToken ct = default) =>
        db.BonusTransactions
            .AsNoTracking()
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .Take(limit)
            .ToListAsync(ct);

    public async Task AddTransactionAsync(BonusTransaction transaction, CancellationToken ct = default)
    {
        db.BonusTransactions.Add(transaction);
        await db.SaveChangesAsync(ct);
    }

    public async Task<bool> AdjustUserBalanceAsync(int userId, decimal delta, CancellationToken ct = default)
    {
        var user = await db.Users.FindAsync([userId], ct);
        if (user is null) return false;
        user.BonusBalance += delta;
        await db.SaveChangesAsync(ct);
        return true;
    }
}
