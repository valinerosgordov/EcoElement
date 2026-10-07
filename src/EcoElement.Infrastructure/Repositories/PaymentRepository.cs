using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class PaymentRepository(AppDbContext db) : IPaymentRepository
{
    public Task ReloadAsync(Payment payment, CancellationToken ct = default) => db.Entry(payment).ReloadAsync(ct);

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

    public async Task<Payment> GetOrAddAttemptAsync(Payment payment, CancellationToken ct = default)
    {
        var existing = await db.Payments.SingleOrDefaultAsync(p => p.IdempotenceKey == payment.IdempotenceKey, ct).ConfigureAwait(false);
        if (existing is not null) return existing;
        try
        {
            return await AddAsync(payment, ct).ConfigureAwait(false);
        }
        catch (DbUpdateException exception) when (exception.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteErrorCode: 19 })
        {
            db.Entry(payment).State = EntityState.Detached;
            // Another request reserved this same attempt. Reuse its frozen payload and key.
            var winner = await db.Payments.SingleOrDefaultAsync(p => p.IdempotenceKey == payment.IdempotenceKey, ct).ConfigureAwait(false);
            if (winner is null) throw;
            return winner;
        }
    }

    public async Task UpdateAsync(Payment payment, CancellationToken ct = default)
    {
        var target = db.Payments.Where(p => p.Id == payment.Id);
        if (payment.Status != EcoElement.Domain.Enums.PaymentStatus.Succeeded)
            target = target.Where(p => p.Status != EcoElement.Domain.Enums.PaymentStatus.Succeeded);
        if (payment.Status is EcoElement.Domain.Enums.PaymentStatus.Pending or EcoElement.Domain.Enums.PaymentStatus.WaitingForCapture)
            target = target.Where(p => p.Status != EcoElement.Domain.Enums.PaymentStatus.Canceled);
        // A slow create/status response must not overwrite a webhook's terminal state.
        await target.ExecuteUpdateAsync(update => update
            .SetProperty(p => p.GatewayPaymentId, payment.GatewayPaymentId)
            .SetProperty(p => p.ConfirmationUrl, payment.ConfirmationUrl)
            .SetProperty(p => p.Status, payment.Status)
            .SetProperty(p => p.PaidAt, payment.PaidAt)
            .SetProperty(p => p.UpdatedAt, payment.UpdatedAt), ct).ConfigureAwait(false);
        db.Entry(payment).State = EntityState.Detached;
    }
}
