using System.Net;
using System.Text;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Infrastructure.Payments;
using FluentAssertions;
using Microsoft.Extensions.Options;

namespace EcoElement.Tests.Infrastructure;

public sealed class YooKassaGatewayTests
{
    [Fact]
    public async Task CreatePayment_UsesConfirmedTaxCodesAndStableIdempotenceKey()
    {
        using var handler = new RecordingHandler();
        using var http = new HttpClient(handler);
        var gateway = new YooKassaGateway(http, Options.Create(new YooKassaOptions
        {
            ShopId = "test-shop", SecretKey = "test-only", PublicBaseUrl = "https://example.test",
        }));
        var request = new GatewayPaymentRequest(1, 785m, "Оплата заказа №1 — EcoElement", CustomerPhone: "+79990000000",
            ReceiptLines: [new("Пастила Малина, 50 г", 1, 350m, "commodity"), new("Доставка", 1, 435m, "service")],
            IdempotenceKey: "persistent-attempt-key");
        var ct = TestContext.Current.CancellationToken;
        (await gateway.CreatePaymentAsync(request, ct)).IsSuccess.Should().BeTrue();
        (await gateway.CreatePaymentAsync(request, ct)).IsSuccess.Should().BeTrue();
        handler.Keys.Should().Equal("persistent-attempt-key", "persistent-attempt-key");
        using var json = JsonDocument.Parse(handler.Bodies[0]);
        var receipt = json.RootElement.GetProperty("receipt");
        receipt.GetProperty("tax_system_code").GetInt32().Should().Be(2);
        var lines = receipt.GetProperty("items").EnumerateArray().ToArray();
        lines.Should().HaveCount(2);
        lines.Should().OnlyContain(line => line.GetProperty("vat_code").GetInt32() == 7);
        lines[0].GetProperty("amount").GetProperty("value").GetString().Should().Be("350.00");
        lines[1].GetProperty("payment_subject").GetString().Should().Be("service");
        json.RootElement.GetProperty("confirmation").GetProperty("return_url").GetString()
            .Should().Be("https://example.test/payment/result?orderId=1");
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public List<string> Keys { get; } = [];
        public List<string> Bodies { get; } = [];
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Keys.Add(request.Headers.GetValues("Idempotence-Key").Single());
            Bodies.Add(await request.Content!.ReadAsStringAsync(ct));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{"id":"payment-1","status":"pending","amount":{"value":"785.00","currency":"RUB"},"metadata":{"orderId":"1"},"confirmation":{"confirmation_url":"https://yoomoney.ru/checkout/test"}}""", Encoding.UTF8, "application/json"),
            };
        }
    }
}
