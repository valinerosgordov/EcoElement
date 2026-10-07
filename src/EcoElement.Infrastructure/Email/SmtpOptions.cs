using System.Net.Mail;

namespace EcoElement.Infrastructure.Email;

public sealed class SmtpOptions
{
    public const string SectionName = "Email";
    public string SmtpHost { get; set; } = "smtp.mail.ru";
    public int Port { get; set; } = 587;
    public string UserName { get; set; } = "Ecoelement@inbox.ru";
    public string Password { get; set; } = "";
    public string FromAddress { get; set; } = "Ecoelement@inbox.ru";
    public string FromName { get; set; } = "EcoElement";

    public bool IsReady => !string.IsNullOrWhiteSpace(SmtpHost) && Port == 587
        && EmailRecipients.IsAddress(UserName) && EmailRecipients.IsAddress(FromAddress)
        && !string.IsNullOrWhiteSpace(Password);
}

public static class EmailRecipients
{
    public static bool IsAddress(string? value) => value is { Length: > 0 and <= 254 }
        && !value.Any(char.IsWhiteSpace)
        && MailAddress.TryCreate(value, out var address)
        && string.Equals(address.Address, value, StringComparison.OrdinalIgnoreCase)
        && address.Host.Contains('.');

    public static bool TryNormalize(string[]? values, out string[] recipients)
    {
        recipients = [];
        if (values is not { Length: > 0 and <= 20 }) return false;
        var normalized = values.Select(v => v?.Trim()).ToArray();
        if (normalized.Any(v => !IsAddress(v))) return false;
        recipients = normalized.Select(v => v!.ToLowerInvariant()).Distinct().ToArray();
        return true;
    }
}
