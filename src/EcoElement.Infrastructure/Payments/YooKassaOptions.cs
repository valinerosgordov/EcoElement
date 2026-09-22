namespace EcoElement.Infrastructure.Payments;

public sealed class YooKassaOptions
{
    public const string SectionName = "YooKassa";

    public string ShopId { get; set; } = "";
    public string SecretKey { get; set; } = "";
    public string ApiUrl { get; set; } = "https://api.yookassa.ru/v3";
    /// <summary>
    /// Public site origin used to build the confirmation return_url (e.g. "https://ecoelement.ru").
    /// Must be the URL the customer's browser is on, not an internal address.
    /// </summary>
    public string PublicBaseUrl { get; set; } = "";
}
