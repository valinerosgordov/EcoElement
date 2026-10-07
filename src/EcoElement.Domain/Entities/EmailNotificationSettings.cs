namespace EcoElement.Domain.Entities;

public sealed class EmailNotificationSettings
{
    public int Id { get; set; } = 1;
    public bool Enabled { get; set; }
    public string RecipientsJson { get; set; } = "[\"Ecoelement@inbox.ru\"]";
    public DateTime? ActivationUtc { get; set; }
    public string RecipientActivationJson { get; set; } = "{}";
}
