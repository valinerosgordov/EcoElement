using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class PaymentRepository(AppDbContext db) : IPaymentRepository
{
    public Task<Payment?> GetByOrderIdAsync(int orderId, CancellationToken ct = default) =>
        db.Payments
            .Where(p => p.OrderId == orderId)
            .OrderByDescending(p => p.Id)
            .FirstOrDefaultAsync(ct);

    public Task<Payment?> GetByGatewayPaymentIdAsync(string gatewayPaymentId, CancellationToken ct = default) =>
        db.Payments.FirstOrDefaultAsync(p => p.GatewayPaymentId == gatewayPaymentId, ct);

    public async Task<Dictionary<int, Payment>> GetLatestByOrderIdsAsync(IReadOnlyCollection<int> orderIds, CancellationToken ct = default)
    {
        if (orderIds.Count == 0)
            return [];

        // Ordered by id so the loop below naturally keeps the newest payment per order.
        var payments = await db.Payments
            .AsNoTracking()
            .Where(p => orderIds.Contains(p.OrderId))
            .OrderBy(p => p.Id)
            .ToListAsync(ct);

        var latest = new Dictionary<int, Payment>(payments.Count);
        foreach (var payment in payments)
            latest[payment.OrderId] = payment;

        return latest;
    }

    public async Task<Payment> AddAsync(Payment payment, CancellationToken ct = default)
    {
        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);
        return payment;
    }

    public Task UpdateAsync(Payment payment, CancellationToken ct = default)
    {
        db.Payments.Update(payment);
        return db.SaveChangesAsync(ct);
    }
}
