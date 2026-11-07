using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using EcoElement.Application.DTOs;
using EcoElement.Infrastructure.Delivery;
using FluentAssertions;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Tests.Infrastructure;

public sealed class YandexDeliveryServiceTests
{
    private const string GeocodeResponse = "[{\"lon\":\"37.6173\",\"lat\":\"55.7558\",\"display_name\":\"Москва, Россия\"}]";

    [Theory]
    [InlineData("Тула")]
    [InlineData("")]
    [InlineData("   ")]
    public async Task CalculateAsync_OtherOrMissingCity_DoesNotRequestLocalDelivery(string city)
    {
        var handler = new RoutingHandler("{\"offers\":[]}");
        using var http = new HttpClient(handler);
        var service = CreateService(http);

        var result = await service.CalculateAsync(city, 0.5m);

        result.Should().BeEmpty();
        handler.RequestCount.Should().Be(0);
    }

    [Fact]
    public async Task CalculateAsync_WithoutToken_DoesNotCallExternalServices()
    {
        var handler = new RoutingHandler("{\"offers\":[]}");
        using var http = new HttpClient(handler);

        var result = await CreateService(http, token: "").CalculateAsync("Москва", 0.5m);

        result.Should().BeEmpty();
        handler.RequestCount.Should().Be(0);
    }

    [Fact]
    public async Task CalculateAsync_Moscow_SendsWarehouseAndDestinationCoordinates()
    {
        var handler = new RoutingHandler("{\"offers\":[{\"price\":{\"total_price\":\"450.50\",\"total_price_with_vat\":\"540.60\"},\"taxi_class\":\"courier\"}]}");
        using var http = new HttpClient(handler);

        var result = await CreateService(http).CalculateAsync("  г. москва  ", 0.5m);

        var option = result.Should().ContainSingle().Subject;
        option.Price.Should().Be(540.60m);
        option.TaxiClass.Should().Be("courier");
        using var request = JsonDocument.Parse(handler.RequestBody!);
        var points = request.RootElement.GetProperty("route_points");
        points[0].GetProperty("fullname").GetString().Should().Be("Москва, Окружной проезд, 15");
        points[0].GetProperty("coordinates")[0].GetDouble().Should().BeApproximately(37.7416375, 0.000001);
        points[0].GetProperty("coordinates")[1].GetDouble().Should().BeApproximately(55.7887553, 0.000001);
        points[1].GetProperty("coordinates")[0].GetDouble().Should().BeApproximately(37.6173, 0.000001);
        points[1].GetProperty("coordinates")[1].GetDouble().Should().BeApproximately(55.7558, 0.000001);
        handler.Authorization.Should().Be("Bearer test-token");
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
            using var http = new HttpClient(new RoutingHandler($"{{\"offers\":[{{\"price\":{{\"total_price\":{priceJson}}}}}]}}"));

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
    [InlineData("null")]
    [InlineData("{\"total_price\":null}")]
    [InlineData("{\"total_price\":\"invalid\"}")]
    [InlineData("{\"total_price\":\"450,50\"}")]
    [InlineData("{\"total_price\":0}")]
    [InlineData("{\"total_price\":-10}")]
    public async Task CalculateAsync_MissingOrInvalidPrice_DoesNotOfferFreeDelivery(string price)
    {
        using var http = new HttpClient(new RoutingHandler($"{{\"offers\":[{{\"price\":{price}}}]}}"));

        var result = await CreateService(http).CalculateAsync("Москва", 0.5m);

        result.Should().BeEmpty();
    }

    [Fact]
    public async Task CalculateAsync_NoAvailableOffer_ReturnsEmpty()
    {
        using var http = new HttpClient(new RoutingHandler("{\"code\":\"estimating.route_too_long\"}", offersStatus: HttpStatusCode.Conflict));

        var result = await CreateService(http).CalculateAsync("Москва", 0.5m);

        result.Should().BeEmpty();
    }

    [Fact]
    public async Task CalculateAsync_AuthenticationFailure_IsNotHidden()
    {
        using var http = new HttpClient(new RoutingHandler("{}", offersStatus: HttpStatusCode.Unauthorized));

        var act = () => CreateService(http).CalculateAsync("Москва", 0.5m);

        await act.Should().ThrowAsync<HttpRequestException>();
    }

    [Fact]
    public async Task ValidateAsync_UsesExactAddressAndSelectedClass()
    {
        var handler = new RoutingHandler("{\"offers\":[{\"price\":{\"total_price\":\"500\"},\"taxi_class\":\"express\"},{\"price\":{\"total_price\":\"400\"},\"taxi_class\":\"courier\"}]}", "[{\"lon\":\"37.65\",\"lat\":\"55.75\",\"display_name\":\"Тверская улица, 1, Москва, Россия\"}]");
        using var http = new HttpClient(handler);
        var selection = new YandexSelectionDto { City = "Москва", Address = "Тверская, 1", TaxiClass = "express" };

        var result = await CreateService(http).ValidateAsync(selection, 500m);

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be(500m);
        handler.GeocodeQuery.Should().Contain(Uri.EscapeDataString("Москва, Тверская, 1"));
        using var request = JsonDocument.Parse(handler.RequestBody!);
        request.RootElement.GetProperty("route_points")[1].GetProperty("fullname").GetString().Should().Be("Тверская улица, 1, Москва, Россия");
    }

    [Fact]
    public async Task ValidateAsync_ChangedPrice_IsRejected()
    {
        var handler = new RoutingHandler("{\"offers\":[{\"price\":{\"total_price\":\"500\"},\"taxi_class\":\"courier\"}]}");
        using var http = new HttpClient(handler);
        var selection = new YandexSelectionDto { City = "Москва", Address = "Тверская, 1", TaxiClass = "courier" };

        var result = await CreateService(http).ValidateAsync(selection, 1m);

        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("изменилась");
    }

    [Fact]
    public async Task ValidateAsync_UnknownAddress_IsRejected()
    {
        var handler = new RoutingHandler("{\"offers\":[]}", "[]");
        using var http = new HttpClient(handler);
        var selection = new YandexSelectionDto { City = "Москва", Address = "Несуществующая улица, 999", TaxiClass = "courier" };

        var result = await CreateService(http).ValidateAsync(selection, 500m);

        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("адрес");
    }

    private static YandexDeliveryService CreateService(HttpClient http, string token = "test-token") =>
        new(http, new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["YandexDelivery:Token"] = token,
        }).Build());

    private sealed class RoutingHandler(
        string offersResponse,
        string geocodeResponse = GeocodeResponse,
        HttpStatusCode offersStatus = HttpStatusCode.OK) : HttpMessageHandler
    {
        public int RequestCount { get; private set; }
        public string? RequestBody { get; private set; }
        public string? Authorization { get; private set; }
        public string? GeocodeQuery { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestCount++;
            if (request.Method == HttpMethod.Get)
            {
                GeocodeQuery = request.RequestUri!.Query;
                return Response(HttpStatusCode.OK, geocodeResponse);
            }

            Authorization = request.Headers.Authorization?.ToString();
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return Response(offersStatus, offersResponse);
        }

        private static HttpResponseMessage Response(HttpStatusCode status, string content) => new(status)
        {
            Content = new StringContent(content, Encoding.UTF8, "application/json"),
        };
    }
}
