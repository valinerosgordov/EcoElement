using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.Extensions.Options;

namespace EcoElement.Infrastructure.Email;

public interface IPasswordResetEmailSender
{
    Task SendAsync(string recipient, string resetUrl, CancellationToken ct);
}

public sealed class PasswordResetEmailSender(IOptions<SmtpOptions> options) : IPasswordResetEmailSender
{
    public async Task SendAsync(string recipient, string resetUrl, CancellationToken ct)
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
            Subject = "Восстановление пароля EcoElement",
            Body = $"Здравствуйте!\n\nЧтобы задать новый пароль, перейдите по ссылке (она действует 30 минут и используется один раз):\n{resetUrl}\n\nЕсли вы не запрашивали восстановление, просто проигнорируйте это письмо.",
            IsBodyHtml = false,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
        };
        message.To.Add(recipient);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(30));
        await client.SendMailAsync(message, timeout.Token).ConfigureAwait(false);
    }
}
