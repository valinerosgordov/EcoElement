using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace EcoElement.Infrastructure.Delivery;

public sealed class YandexShipmentDispatcher(AppDbContext db, YandexDeliveryService yandex)
{
    public async Task ProcessBatchAsync(CancellationToken ct = default)
    {
        var ids = await db.Set<OrderDelivery>()
            .Where(d => d.Provider == "yandex" && d.Status == DeliverySubmissionStatus.AwaitingPayment
                && d.Order.Status != OrderStatus.Cancelled
                && db.Payments.Any(p => p.OrderId == d.OrderId && p.Status == PaymentStatus.Succeeded))
            .OrderBy(d => d.OrderId).Select(d => d.OrderId).Take(5).ToListAsync(ct).ConfigureAwait(false);
        foreach (var id in ids)
        {
            ct.ThrowIfCancellationRequested();
            var delivery = await db.Set<OrderDelivery>().Include(d => d.Order).ThenInclude(o => o.Items).ThenInclude(i => i.Product)
                .Include(d => d.Order).ThenInclude(o => o.User)
                .SingleAsync(d => d.OrderId == id, ct).ConfigureAwait(false);
            delivery.Order.Delivery = delivery;
            var result = await yandex.CreatePickupRequestAsync(delivery.Order, ct).ConfigureAwait(false);
            delivery.Attempts += 1;
            delivery.UpdatedAt = DateTime.UtcNow;
            if (result.IsSuccess)
            {
                delivery.Status = DeliverySubmissionStatus.Created;
                delivery.TrackingNumber = result.Value;
                delivery.LastError = null;
            }
            else if (delivery.Attempts >= 3)
            {
                delivery.Status = DeliverySubmissionStatus.NeedsAttention;
                delivery.LastError = result.Error;
            }
            else delivery.LastError = result.Error;
            await db.SaveChangesAsync(ct).ConfigureAwait(false);
        }
    }
}

public sealed class YandexShipmentWorker(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<YandexShipmentDispatcher>().ProcessBatchAsync(stoppingToken).ConfigureAwait(false);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception) { }
            try { await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken).ConfigureAwait(false); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}
