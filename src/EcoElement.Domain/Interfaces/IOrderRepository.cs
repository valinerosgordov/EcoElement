using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Interfaces;

public interface IOrderRepository
{
    Task ReloadAsync(Order order, CancellationToken ct = default);
    Task<Order?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<List<Order>> GetByUserIdAsync(int userId, CancellationToken ct = default);
    Task<List<Order>> GetAllAsync(OrderStatus? status = null, DateTime? fromUtc = null, DateTime? toUtcExclusive = null, CancellationToken ct = default);
    Task<Order> AddAsync(Order order, CancellationToken ct = default);
    Task UpdateAsync(Order order, CancellationToken ct = default);
    Task<int> GetCountAsync(OrderStatus? status = null, CancellationToken ct = default);
    Task<decimal> GetTotalRevenueAsync(CancellationToken ct = default);
}
