using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class OrderRepository(AppDbContext db) : IOrderRepository
{
    public Task ReloadAsync(Order order, CancellationToken ct = default) => db.Entry(order).ReloadAsync(ct);

    public Task<Order?> GetByIdAsync(int id, CancellationToken ct = default) =>
        db.Orders
            .Include(o => o.Delivery)
            .Include(o => o.Items)
            .Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == id, ct);

    public Task<List<Order>> GetByUserIdAsync(int userId, CancellationToken ct = default) =>
        db.Orders
            .AsNoTracking()
            .Include(o => o.Delivery)
            .Include(o => o.Items)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

    public Task<List<Order>> GetAllAsync(OrderStatus? status = null, DateTime? fromUtc = null, DateTime? toUtcExclusive = null, CancellationToken ct = default)
    {
        var query = db.Orders
            .AsNoTracking()
            .Include(o => o.Delivery)
            .Include(o => o.Items)
            .Include(o => o.User)
            .AsQueryable();

        if (status.HasValue)
            query = query.Where(o => o.Status == status.Value);
        if (fromUtc.HasValue)
            query = query.Where(o => o.CreatedAt >= fromUtc.Value);
        if (toUtcExclusive.HasValue)
            query = query.Where(o => o.CreatedAt < toUtcExclusive.Value);

        return query.OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
    }

    public async Task<Order> AddAsync(Order order, CancellationToken ct = default)
    {
        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);
        return order;
    }

    public Task UpdateAsync(Order order, CancellationToken ct = default)
    {
        // Delivery state belongs to the dispatcher. Updating the whole graph here
        // can overwrite a freshly submitted shipment with a stale payment snapshot.
        db.Entry(order).State = EntityState.Modified;
        return db.SaveChangesAsync(ct);
    }

    public Task<int> GetCountAsync(OrderStatus? status = null, CancellationToken ct = default)
    {
        var query = db.Orders.AsQueryable();
        if (status.HasValue)
            query = query.Where(o => o.Status == status.Value);
        return query.CountAsync(ct);
    }

    public Task<decimal> GetTotalRevenueAsync(CancellationToken ct = default) =>
        db.Orders
            .Where(o => o.Status != OrderStatus.Cancelled)
            .SumAsync(o => o.TotalAmount, ct);
}
