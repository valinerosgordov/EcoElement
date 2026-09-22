using System.Globalization;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Domain.Enums;
using Microsoft.Extensions.Options;

namespace EcoElement.Infrastructure.Payments;

/// <summary>
/// YooKassa adapter over the https://api.yookassa.ru/v3 API. Basic auth (shopId:secretKey)
/// plus a per-request Idempotence-Key; every call surfaces failures as Result, never exceptions.
/// </summary>
public sealed class YooKassaGateway : IPaymentGateway
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _http;
    private readonly YooKassaOptions _options;

    public YooKassaGateway(HttpClient http, IOptions<YooKassaOptions> options)
    {
        _http = http;
        _options = options.Value;
    }

    public bool IsEnabled =>
        !string.IsNullOrWhiteSpace(_options.ShopId)
        && !string.IsNullOrWhiteSpace(_options.SecretKey)
        && !string.IsNullOrWhiteSpace(_options.PublicBaseUrl);

    public async Task<Result<GatewayPayment>> CreatePaymentAsync(GatewayPaymentRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.IdempotenceKey) || request.IdempotenceKey.Length > 64)
            return Result<GatewayPayment>.Failure("Ключ платёжной попытки не задан");
        var returnUrl = $"{_options.PublicBaseUrl.TrimEnd('/')}/payment/result?orderId={request.OrderId}";

        // The shop has mandatory fiscalization in the merchant cabinet — a payment
        // without a receipt is rejected with 400 "Receipt is missing or illegal".
        Dictionary<string, string>? receiptCustomer = null;
        if (!string.IsNullOrWhiteSpace(request.CustomerEmail))
            receiptCustomer = new Dictionary<string, string> { ["email"] = request.CustomerEmail };
        else if (!string.IsNullOrWhiteSpace(request.CustomerPhone))
            receiptCustomer = new Dictionary<string, string> { ["phone"] = request.CustomerPhone };

        object? receipt = request.ReceiptLines is { Count: > 0 } lines ? new
        {
            customer = receiptCustomer,
            tax_system_code = _options.TaxSystemCode,
            items = lines.Select(l => new
            {
                description = l.Description.Length <= 128 ? l.Description : l.Description[..128],
                quantity = l.Quantity.ToString("0.000", CultureInfo.InvariantCulture),
                amount = new
                {
                    value = l.UnitAmount.ToString("0.00", CultureInfo.InvariantCulture),
                    currency = "RUB",
                },
                vat_code = _options.VatCode,
                payment_mode = "full_prepayment",
                payment_subject = l.PaymentSubject,
            }),
        } : null;

        var payload = new Dictionary<string, object?>
        {
            ["amount"] = new
            {
                value = request.Amount.ToString("0.00", CultureInfo.InvariantCulture),
                currency = "RUB",
            },
            ["capture"] = true,
            ["confirmation"] = new
            {
                type = "redirect",
                return_url = returnUrl,
            },
            ["description"] = request.Description,
            ["metadata"] = new Dictionary<string, string>
            {
                ["orderId"] = request.OrderId.ToString(CultureInfo.InvariantCulture),
            },
            ["receipt"] = receipt,
        };

        using var httpRequest = new HttpRequestMessage(HttpMethod.Post, $"{_options.ApiUrl.TrimEnd('/')}/payments")
        {
            Content = JsonContent.Create(payload, options: JsonOptions),
        };
        SetAuth(httpRequest);
        httpRequest.Headers.Add("Idempotence-Key", request.IdempotenceKey);

        return await SendAsync(httpRequest, ct);
    }

    public async Task<Result<GatewayPayment>> GetPaymentAsync(string gatewayPaymentId, CancellationToken ct = default)
    {
        using var httpRequest = new HttpRequestMessage(
            HttpMethod.Get,
            $"{_options.ApiUrl.TrimEnd('/')}/payments/{Uri.EscapeDataString(gatewayPaymentId)}");
        SetAuth(httpRequest);

        return await SendAsync(httpRequest, ct);
    }

    private async Task<Result<GatewayPayment>> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        HttpResponseMessage response;
        try
        {
            response = await _http.SendAsync(request, ct);
        }
        catch (HttpRequestException)
        {
            return Result<GatewayPayment>.Failure("Платёжный сервис недоступен");
        }
        catch (TaskCanceledException)
        {
            return Result<GatewayPayment>.Failure("Платёжный сервис не ответил вовремя");
        }

        using (response)
        {
            if (!response.IsSuccessStatusCode)
                return Result<GatewayPayment>.Failure($"YooKassa API returned {(int)response.StatusCode}");

            JsonElement json;
            try
            {
                json = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
            }
            catch (JsonException)
            {
                return Result<GatewayPayment>.Failure("YooKassa API returned malformed JSON");
            }

            return ParsePayment(json) is { } payment
                ? Result<GatewayPayment>.Success(payment)
                : Result<GatewayPayment>.Failure("YooKassa API response is missing required payment fields");
        }
    }

    private static GatewayPayment? ParsePayment(JsonElement json)
    {
        var id = json.TryGetProperty("id", out var idElement) ? idElement.GetString() : null;
        if (string.IsNullOrWhiteSpace(id))
            return null;

        var status = json.TryGetProperty("status", out var statusElement) ? statusElement.GetString() : null;

        var amount = 0m;
        if (json.TryGetProperty("amount", out var amountElement)
            && amountElement.TryGetProperty("value", out var valueElement)
            && valueElement.ValueKind == JsonValueKind.String
            && decimal.TryParse(valueElement.GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out var parsed))
        {
            amount = parsed;
        }

        string? confirmationUrl = null;
        if (json.TryGetProperty("confirmation", out var confirmation)
            && confirmation.TryGetProperty("confirmation_url", out var urlElement))
        {
            confirmationUrl = urlElement.GetString();
        }

        int? metadataOrderId = null;
        if (json.TryGetProperty("metadata", out var metadata)
            && metadata.TryGetProperty("orderId", out var orderElement)
            && orderElement.ValueKind == JsonValueKind.String
            && int.TryParse(orderElement.GetString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var metaOrder))
        {
            metadataOrderId = metaOrder;
        }

        return new GatewayPayment
        {
            Id = id,
            Status = status switch
            {
                "pending" => PaymentStatus.Pending,
                "waiting_for_capture" => PaymentStatus.WaitingForCapture,
                "succeeded" => PaymentStatus.Succeeded,
                "canceled" => PaymentStatus.Canceled,
                _ => PaymentStatus.Pending,
            },
            Amount = amount,
            ConfirmationUrl = confirmationUrl,
            MetadataOrderId = metadataOrderId,
        };
    }

    private void SetAuth(HttpRequestMessage request)
    {
        var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_options.ShopId}:{_options.SecretKey}"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", credentials);
    }
}
