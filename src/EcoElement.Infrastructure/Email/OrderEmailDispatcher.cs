using System.Net.Mail;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EcoElement.Infrastructure.Email;

public sealed class OrderEmailDispatcher(AppDbContext db, IOrderEmailSender sender, IOptions<SmtpOptions> options)
{
    private const int MaxAttempts = 5;

    public async Task RunOnceAsync(CancellationToken ct = default)
    {
        var settings = await db.EmailNotificationSettings.AsNoTracking().SingleAsync(s => s.Id == 1, ct).ConfigureAwait(false);
        if (!options.Value.IsReady || !settings.Enabled || settings.ActivationUtc is not { } cutoff) return;
        var recipients = EmailSettingsService.ReadRecipients(settings).Select(r => r.ToLowerInvariant()).ToArray();
        var activations = EmailSettingsService.ReadActivations(settings);
        foreach (var recipient in recipients)
        {
            var recipientCutoff = activations.GetValueOrDefault(recipient, cutoff);
            await QueueAsync("Created", recipient, recipientCutoff, ct).ConfigureAwait(false);
            await QueueAsync("Paid", recipient, recipientCutoff, ct).ConfigureAwait(false);
        }

        var now = DateTime.UtcNow;
        await db.OrderEmailDeliveries.Where(d => d.Status == "Sending" && d.LeaseUntil < now && d.Attempts >= MaxAttempts)
            .ExecuteUpdateAsync(s => s.SetProperty(d => d.Status, "Failed").SetProperty(d => d.LastError, "Исчерпаны попытки после прерванной отправки."), ct).ConfigureAwait(false);
        var ids = await db.OrderEmailDeliveries.AsNoTracking()
            .Where(d => d.Attempts < MaxAttempts && ((d.Status == "Pending" && (d.NextAttemptAt == null || d.NextAttemptAt <= now)) || (d.Status == "Sending" && d.LeaseUntil < now)))
            .OrderBy(d => d.Id).Select(d => d.Id).Take(10).ToListAsync(ct).ConfigureAwait(false);
        foreach (var id in ids)
        {
            // Re-read before each delivery so disabling notifications stops the batch.
            settings = await db.EmailNotificationSettings.AsNoTracking().SingleAsync(s => s.Id == 1, ct).ConfigureAwait(false);
            if (!settings.Enabled) return;
            var delivery = await db.OrderEmailDeliveries.AsNoTracking().SingleAsync(d => d.Id == id, ct).ConfigureAwait(false);
            if (!EmailSettingsService.ReadRecipients(settings).Contains(delivery.Recipient, StringComparer.OrdinalIgnoreCase))
            {
                var expiry = DateTime.UtcNow;
                await db.OrderEmailDeliveries.Where(d => d.Id == id && (d.Status == "Pending" || (d.Status == "Sending" && d.LeaseUntil < expiry)))
                    .ExecuteUpdateAsync(s => s.SetProperty(d => d.Status, "Failed").SetProperty(d => d.LastError, "Получатель удалён из настроек."), ct).ConfigureAwait(false);
                continue;
            }
            now = DateTime.UtcNow;
            var token = Guid.NewGuid().ToString("N");
            var claimed = await db.OrderEmailDeliveries.Where(d => d.Id == id && d.Attempts < MaxAttempts &&
                    ((d.Status == "Pending" && (d.NextAttemptAt == null || d.NextAttemptAt <= now)) || (d.Status == "Sending" && d.LeaseUntil < now)))
                .ExecuteUpdateAsync(s => s.SetProperty(d => d.Status, "Sending").SetProperty(d => d.Attempts, d => d.Attempts + 1)
                    .SetProperty(d => d.LeaseToken, token).SetProperty(d => d.LeaseUntil, now.AddMinutes(2)), ct).ConfigureAwait(false);
            if (claimed == 0) continue;
            string? error = null;
            try { await sender.SendAsync(delivery, ct).ConfigureAwait(false); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception ex) when (ex is SmtpException or OperationCanceledException or InvalidOperationException or System.Net.Sockets.SocketException)
            {
                // Provider exceptions may contain credentials or customer data; persist only controlled text.
                error = ex is OperationCanceledException ? "SMTP не ответил за 30 секунд." : "SMTP не принял письмо. Проверьте настройки и доступность сервера.";
            }
            var attempts = delivery.Attempts + 1;
            now = DateTime.UtcNow;
            await db.OrderEmailDeliveries.Where(d => d.Id == id && d.LeaseToken == token)
                .ExecuteUpdateAsync(s => s.SetProperty(d => d.Status, error == null ? "Sent" : attempts >= MaxAttempts ? "Failed" : "Pending")
                    .SetProperty(d => d.SentAt, error == null ? now : (DateTime?)null)
                    .SetProperty(d => d.NextAttemptAt, error == null ? null : (DateTime?)now.AddMinutes(Math.Pow(2, attempts)))
                    .SetProperty(d => d.LastError, error).SetProperty(d => d.LeaseToken, (string?)null).SetProperty(d => d.LeaseUntil, (DateTime?)null), ct).ConfigureAwait(false);
        }
    }

    private async Task QueueAsync(string eventType, string recipient, DateTime cutoff, CancellationToken ct)
    {
        var orders = db.Orders.AsNoTracking().Where(o => !db.OrderEmailDeliveries.Any(d => d.OrderId == o.Id && d.EventType == eventType && d.Recipient == recipient));
        orders = eventType == "Created" ? orders.Where(o => o.CreatedAt >= cutoff)
            : orders.Where(o => db.Payments.Any(p => p.OrderId == o.Id && p.Status == PaymentStatus.Succeeded && (p.PaidAt ?? p.UpdatedAt ?? p.CreatedAt) >= cutoff));
        var batch = await orders.OrderBy(o => o.Id).Take(50).Include(o => o.Items).ThenInclude(i => i.Product)
            .Include(o => o.User).Include(o => o.Delivery).ToListAsync(ct).ConfigureAwait(false);
        foreach (var order in batch)
        {
            DateTime? paidAt = eventType == "Paid" ? await db.Payments.Where(p => p.OrderId == order.Id && p.Status == PaymentStatus.Succeeded)
                .Select(p => (DateTime?)(p.PaidAt ?? p.UpdatedAt ?? p.CreatedAt)).MinAsync(ct).ConfigureAwait(false) : null;
            var subject = OrderEmailContent.Subject(order, eventType);
            var body = OrderEmailContent.Body(order, eventType, paidAt);
            var now = DateTime.UtcNow;
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT OR IGNORE INTO "OrderEmailDeliveries"
                    ("OrderId", "EventType", "Recipient", "Subject", "Body", "Status", "Attempts", "CreatedAt")
                VALUES ({order.Id}, {eventType}, {recipient}, {subject}, {body}, 'Pending', 0, {now})
                """, ct).ConfigureAwait(false);
        }
    }
}
