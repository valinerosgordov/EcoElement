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

    /// <summary>
    /// VAT rate code for fiscal receipts (the shop has mandatory 54-ФЗ fiscalization on).
    /// 1=20%, 2=10%, 3=5%, 4=7%, 5=1.5% (calculated), 6=no VAT. Default 6 — confirm the
    /// real tax regime with the merchant's accountant; changing it is config-only.
    /// </summary>
    public int VatCode { get; set; } = 6;
}
