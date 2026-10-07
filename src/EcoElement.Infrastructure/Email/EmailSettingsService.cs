using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EcoElement.Infrastructure.Email;

public sealed record EmailSettingsDto(bool Enabled, string[] Recipients, bool SmtpReady, string ConfigurationMessage, DateTime? ActivationUtc);
public sealed record UpdateEmailSettingsDto(bool Enabled, string[]? Recipients);
public sealed record EmailDeliveryDto(int Id, int OrderId, string EventType, string Recipient, string Status, int Attempts, DateTime CreatedAt, DateTime? SentAt, string? LastError);

public sealed class EmailSettingsService(AppDbContext db, IOptions<SmtpOptions> options)
{
    public async Task<EmailSettingsDto> GetAsync(CancellationToken ct = default)
    {
        var settings = await db.EmailNotificationSettings.AsNoTracking().SingleAsync(s => s.Id == 1, ct).ConfigureAwait(false);
        return Map(settings);
    }

    public async Task<Result<EmailSettingsDto>> UpdateAsync(UpdateEmailSettingsDto dto, CancellationToken ct = default)
    {
        if (!EmailRecipients.TryNormalize(dto.Recipients, out var recipients))
            return Result<EmailSettingsDto>.Failure("Укажите от 1 до 20 корректных email-адресов без имени получателя.");
        if (dto.Enabled && !options.Value.IsReady)
            return Result<EmailSettingsDto>.Failure("SMTP не настроен: требуется пароль приложения и корректные настройки сервера на порту 587.");

        var settings = await db.EmailNotificationSettings.SingleAsync(s => s.Id == 1, ct).ConfigureAwait(false);
        var previousRecipients = ReadRecipients(settings);
        var now = DateTime.UtcNow;
        var activations = ReadActivations(settings);
        if (dto.Enabled)
        {
            if (!settings.Enabled) settings.ActivationUtc = now;
            // Preserve existing recipients' unqueued events; new recipients start now.
            activations = recipients.ToDictionary(r => r, r => settings.Enabled && previousRecipients.Contains(r, StringComparer.OrdinalIgnoreCase)
                ? activations.GetValueOrDefault(r, settings.ActivationUtc ?? now) : now);
            settings.RecipientActivationJson = JsonSerializer.Serialize(activations);
        }
        settings.Enabled = dto.Enabled;
        settings.RecipientsJson = JsonSerializer.Serialize(recipients);
        await db.SaveChangesAsync(ct).ConfigureAwait(false);
        return Result<EmailSettingsDto>.Success(Map(settings));
    }

    public Task<List<EmailDeliveryDto>> GetDeliveriesAsync(CancellationToken ct = default) => db.OrderEmailDeliveries
        .AsNoTracking().OrderByDescending(d => d.Id).Take(50)
        .Select(d => new EmailDeliveryDto(d.Id, d.OrderId, d.EventType, d.Recipient, d.Status, d.Attempts, d.CreatedAt, d.SentAt, d.LastError))
        .ToListAsync(ct);

    public static string[] ReadRecipients(EmailNotificationSettings settings) => JsonSerializer.Deserialize<string[]>(settings.RecipientsJson) ?? [];
    public static Dictionary<string, DateTime> ReadActivations(EmailNotificationSettings settings) => JsonSerializer.Deserialize<Dictionary<string, DateTime>>(settings.RecipientActivationJson) ?? [];

    private EmailSettingsDto Map(EmailNotificationSettings settings) => new(settings.Enabled, ReadRecipients(settings), options.Value.IsReady,
        options.Value.IsReady ? "SMTP настроен. Подключение проверяется при отправке уведомления." : "SMTP не настроен: добавьте пароль приложения и проверьте сервер, порт 587 и адрес отправителя.", settings.ActivationUtc);
}
