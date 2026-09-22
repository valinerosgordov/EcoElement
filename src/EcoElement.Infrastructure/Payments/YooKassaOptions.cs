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
    /// YooKassa: 1=no VAT, 7=5%, 8=7%, 9=5/105, 11=22%.
    /// Merchant confirmed VAT 5% on 2026-09-22. Prices already include VAT.
    /// </summary>
    public int VatCode { get; set; } = 7;
    /// <summary>2 = simplified taxation, income (УСН «доходы»), confirmed by the merchant.</summary>
    public int TaxSystemCode { get; set; } = 2;
}
