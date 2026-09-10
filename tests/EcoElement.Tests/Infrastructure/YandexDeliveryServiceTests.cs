using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using EcoElement.Infrastructure.Delivery;
using FluentAssertions;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Tests.Infrastructure;

public sealed class YandexDeliveryServiceTests
{
    [Theory]
    [InlineData("Тула")]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CalculateAsync_UnknownCity_DoesNotRequestATariffForAnotherCity(string city)
    {
        var handler = new ResponseHandler("{\"price\":{\"total_price\":\"450.50\"}}");
        using var http = new HttpClient(handler);
        var service = CreateService(http);

        var result = await service.CalculateAsync(city, 0.5m);

        result.Should().BeEmpty();
        handler.RequestCount.Should().Be(0);
    }

    [Fact]
    public async Task CalculateAsync_KnownCity_SendsItsCoordinates()
    {
        var handler = new ResponseHandler("{\"price\":{\"total_price\":\"450.50\"}}");
        using var http = new HttpClient(handler);

        var result = await CreateService(http).CalculateAsync("  казань  ", 0.5m);

        result.Should().ContainSingle();
        using var request = JsonDocument.Parse(handler.RequestBody!);
        var coordinates = request.RootElement.GetProperty("route_points")[1].GetProperty("coordinates");
        coordinates[0].GetSingle().Should().BeApproximately(49.1221f, 0.0001f);
        coordinates[1].GetSingle().Should().BeApproximately(55.7887f, 0.0001f);
    }

    [Theory]
    [InlineData("ru-RU", "\"450.50\"")]
    [InlineData("en-US", "\"450.50\"")]
    [InlineData("ru-RU", "450.50")]
    public async Task CalculateAsync_ValidPrice_IsIndependentOfServerCulture(string culture, string priceJson)
    {
        var previousCulture = CultureInfo.CurrentCulture;
        try
        {
            CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo(culture);
            using var http = new HttpClient(new ResponseHandler($"{{\"price\":{{\"total_price\":{priceJson}}}}}"));

            var result = await CreateService(http).CalculateAsync("Москва", 0.5m);

            result.Should().ContainSingle().Which.Price.Should().Be(450.50m);
        }
        finally
        {
            CultureInfo.CurrentCulture = previousCulture;
        }
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("{\"price\":null}")]
    [InlineData("{\"price\":{}}")]
    [InlineData("{\"price\":{\"total_price\":null}}")]
    [InlineData("{\"price\":{\"total_price\":\"invalid\"}}")]
    [InlineData("{\"price\":{\"total_price\":\"450,50\"}}")]
    [InlineData("{\"price\":{\"total_price\":0}}")]
    [InlineData("{\"price\":{\"total_price\":-10}}")]
    public async Task CalculateAsync_MissingOrInvalidPrice_DoesNotOfferFreeDelivery(string response)
    {
        using var http = new HttpClient(new ResponseHandler(response));

        var result = await CreateService(http).CalculateAsync("Москва", 0.5m);

        result.Should().BeEmpty();
    }

    private static YandexDeliveryService CreateService(HttpClient http) =>
        new(http, new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["YandexDelivery:Token"] = "test-token",
        }).Build());

    private sealed class ResponseHandler(string response) : HttpMessageHandler
    {
        public int RequestCount { get; private set; }
        public string? RequestBody { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestCount++;
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(response, Encoding.UTF8, "application/json"),
            };
        }
    }
}
