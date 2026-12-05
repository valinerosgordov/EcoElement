using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Delivery;

/// <summary>Durable, at-most-once submission followed by reconciliation after any ambiguous outcome.</summary>
public sealed class CdekShipmentDispatcher(AppDbContext db, ICdekShipmentGateway gateway)
{
    private const int MaxAttempts = 12;

    public async Task ProcessBatchAsync(CancellationToken ct = default)
    {
        if (!gateway.IsShipmentEnabled) return;

        var now = DateTime.UtcNow;
        var ids = await Eligible(now).OrderBy(d => d.OrderId).Select(d => d.OrderId)
            .Take(10).ToListAsync(ct).ConfigureAwait(false);
        foreach (var id in ids)
        {
            ct.ThrowIfCancellationRequested();
            now = DateTime.UtcNow;
            var lease = now.AddMinutes(2);
            var claimed = await Eligible(now).Where(d => d.OrderId == id).ExecuteUpdateAsync(s => s
                .SetProperty(d => d.LeaseUntil, lease)
                .SetProperty(d => d.Attempts, d => d.Attempts + 1)
                .SetProperty(d => d.UpdatedAt, now), ct).ConfigureAwait(false);
            if (claimed != 1) continue;

            var delivery = await db.Set<OrderDelivery>().AsNoTracking()
                .Include(d => d.Order).ThenInclude(o => o.Items).ThenInclude(i => i.Product)
                .Include(d => d.Order).ThenInclude(o => o.User)
                .SingleAsync(d => d.OrderId == id, ct).ConfigureAwait(false);
            delivery.Order.Delivery = delivery;
            CdekShipmentResult result;
            try
            {
                if (delivery.Status == DeliverySubmissionStatus.AwaitingPayment)
                {
                    var request = gateway.BuildShipmentRequest(delivery.Order);
                    if (!request.IsSuccess)
                    {
                        await FinishAsync(delivery, lease, new(CdekShipmentState.Rejected,
                            Error: "Проверьте настройки отправителя и данные доставки заказа."), ct).ConfigureAwait(false);
                        continue;
                    }

                    // This commit precedes HTTP. A crash after it must never cause another blind POST.
                    var prepared = await Owned(id, lease).Where(d => d.Order.Status != OrderStatus.Cancelled &&
                            db.Payments.Any(p => p.OrderId == d.OrderId && p.Status == PaymentStatus.Succeeded))
                        .ExecuteUpdateAsync(s => s
                            .SetProperty(d => d.RequestJson, request.Value)
                            .SetProperty(d => d.Status, DeliverySubmissionStatus.Submitting), ct).ConfigureAwait(false);
                    if (prepared != 1) continue;
                    result = await gateway.SubmitAsync(request.Value!, ct).ConfigureAwait(false);
                }
                else
                {
                    result = await gateway.FindAsync(delivery.Uuid, $"eco-{id}", ct).ConfigureAwait(false);
                }
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception)
            {
                // Request bodies contain personal data; exceptions may contain credentials or HTTP payloads.
                result = new(CdekShipmentState.Unknown, Error: "Не удалось проверить ответ СДЭК. Запланирована повторная проверка.");
            }
            await FinishAsync(delivery, lease, result, ct).ConfigureAwait(false);
        }
    }

    private IQueryable<OrderDelivery> Eligible(DateTime now) => db.Set<OrderDelivery>().Where(d =>
        (d.Provider == null || d.Provider == "" || d.Provider == "cdek") &&
        (d.Status == DeliverySubmissionStatus.AwaitingPayment || d.Status == DeliverySubmissionStatus.Submitting ||
         d.Status == DeliverySubmissionStatus.Accepted) &&
        (d.NextAttemptAt == null || d.NextAttemptAt <= now) &&
        (d.LeaseUntil == null || d.LeaseUntil <= now) &&
        d.Order.Status != OrderStatus.Cancelled &&
        db.Payments.Any(p => p.OrderId == d.OrderId && p.Status == PaymentStatus.Succeeded));

    private IQueryable<OrderDelivery> Owned(int id, DateTime lease) => db.Set<OrderDelivery>()
        .Where(d => d.OrderId == id && d.LeaseUntil == lease && d.LeaseUntil > DateTime.UtcNow);

    private async Task FinishAsync(OrderDelivery delivery, DateTime lease, CdekShipmentResult result, CancellationToken ct)
    {
        var created = result.State == CdekShipmentState.Created && !string.IsNullOrWhiteSpace(result.TrackingNumber);
        var attention = !created && (result.State == CdekShipmentState.Rejected || delivery.Attempts >= MaxAttempts);
        var status = created ? DeliverySubmissionStatus.Created : attention ? DeliverySubmissionStatus.NeedsAttention :
            result.State == CdekShipmentState.Accepted || !string.IsNullOrWhiteSpace(result.Uuid ?? delivery.Uuid)
                ? DeliverySubmissionStatus.Accepted : DeliverySubmissionStatus.Submitting;
        // Only controlled messages are persisted; gateway exception text and request data are never exposed.
        var error = created ? null : attention
            ? "Требуется проверка отправления в СДЭК. Автоматическая повторная отправка отключена во избежание дубля."
            : result.State is CdekShipmentState.Unknown or CdekShipmentState.NotFound
                ? "Результат отправки пока не подтверждён. Выполняется поиск отправления в СДЭК."
                : null;
        if (!created && result.Diagnostic is { } diagnostic)
            error = diagnostic.Summary + (error is null ? "." : ". " + error);
        var now = DateTime.UtcNow;
        DateTime? next = created || attention ? null : now.AddSeconds(Math.Min(3600, 30 * Math.Pow(2, Math.Min(delivery.Attempts - 1, 7))));
        var uuid = result.Uuid ?? delivery.Uuid;
        var tracking = result.TrackingNumber ?? delivery.TrackingNumber;
        await Owned(delivery.OrderId, lease).ExecuteUpdateAsync(s => s
            .SetProperty(d => d.Status, status)
            .SetProperty(d => d.Uuid, uuid)
            .SetProperty(d => d.TrackingNumber, tracking)
            .SetProperty(d => d.LastError, error)
            .SetProperty(d => d.NextAttemptAt, next)
            .SetProperty(d => d.LeaseUntil, (DateTime?)null)
            .SetProperty(d => d.UpdatedAt, now), ct).ConfigureAwait(false);
    }
}
