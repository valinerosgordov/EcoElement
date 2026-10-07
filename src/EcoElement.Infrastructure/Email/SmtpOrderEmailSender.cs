using System.Net;
using System.Net.Mail;
using System.Text;
using EcoElement.Domain.Entities;
using Microsoft.Extensions.Options;

namespace EcoElement.Infrastructure.Email;

public interface IOrderEmailSender
{
    Task SendAsync(OrderEmailDelivery delivery, CancellationToken ct);
}

public sealed class SmtpOrderEmailSender(IOptions<SmtpOptions> options) : IOrderEmailSender
{
    public async Task SendAsync(OrderEmailDelivery delivery, CancellationToken ct)
    {
        var settings = options.Value;
        if (!settings.IsReady) throw new InvalidOperationException("SMTP is not configured");
        using var client = new SmtpClient(settings.SmtpHost, settings.Port)
        {
            EnableSsl = true,
            UseDefaultCredentials = false,
            Credentials = new NetworkCredential(settings.UserName, settings.Password),
            DeliveryMethod = SmtpDeliveryMethod.Network,
        };
        using var message = new MailMessage
        {
            From = new MailAddress(settings.FromAddress, settings.FromName, Encoding.UTF8),
            Subject = delivery.Subject,
            Body = delivery.Body,
            IsBodyHtml = false,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
        };
        message.To.Add(delivery.Recipient);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(30));
        await client.SendMailAsync(message, timeout.Token).ConfigureAwait(false);
    }
}
