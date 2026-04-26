using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IBonusRepository
{
    Task<List<BonusTransaction>> GetByUserAsync(int userId, int limit = 50, CancellationToken ct = default);
    Task AddTransactionAsync(BonusTransaction transaction, CancellationToken ct = default);
    Task<bool> AdjustUserBalanceAsync(int userId, decimal delta, CancellationToken ct = default);
}
