using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class YandexDeliveryService : IYandexCheckout
{
    private const string OffersUrl = "https://b2b.taxi.yandex.net/b2b/cargo/integration/v2/offers/calculate";
    private readonly HttpClient _http;
    private readonly string _token;
    private readonly string _geocoderUrl;
    private readonly string _originAddress;
    private readonly string _originCity;
    private readonly double _originLongitude;
    private readonly double _originLatitude;

    public YandexDeliveryService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _token = config["YandexDelivery:Token"]?.Trim() ?? "";
        _geocoderUrl = config["YandexDelivery:GeocoderUrl"] ?? "https://nominatim.openstreetmap.org/search";
        _originAddress = config["YandexDelivery:Origin:Address"] ?? "Москва, Окружной проезд, 15";
        _originCity = config["YandexDelivery:Origin:City"] ?? "Москва";
        _originLongitude = Number(config["YandexDelivery:Origin:Longitude"], 37.7416375);
        _originLatitude = Number(config["YandexDelivery:Origin:Latitude"], 55.7887553);
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightKg, string? address = null, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_token) || weightKg <= 0 || !IsOriginCity(cityName))
            return [];

        try
        {
            var destination = await GeocodeAsync(DestinationQuery(cityName, address), ct);
            return destination is null ? [] : await GetOffersAsync(destination, weightKg, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw new HttpRequestException($"Yandex delivery calculation failed: {ex.Message}", ex);
        }
    }

    public async Task<Result<decimal>> ValidateAsync(YandexSelectionDto selection, decimal expectedCost, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_token))
            return Result<decimal>.Failure("Доставка Яндексом временно недоступна");
        if (!IsOriginCity(selection.City))
            return Result<decimal>.Failure($"Яндекс Доставка доступна только в городе {_originCity}");
        if (string.IsNullOrWhiteSpace(selection.Address) || selection.Address.Length > 255
            || string.IsNullOrWhiteSpace(selection.TaxiClass) || selection.TaxiClass.Length > 40)
            return Result<decimal>.Failure("Повторно выберите тариф и укажите адрес доставки Яндексом");

        try
        {
            var destination = await GeocodeAsync(DestinationQuery(selection.City!, selection.Address), ct);
            if (destination is null)
                return Result<decimal>.Failure("Не удалось найти адрес доставки. Уточните улицу и номер дома.");

            var offers = await GetOffersAsync(destination, 1m, ct);
            var current = offers.Where(o => string.Equals(o.TaxiClass, selection.TaxiClass, StringComparison.OrdinalIgnoreCase))
                .OrderBy(o => o.Price).FirstOrDefault();
            if (current is null)
                return Result<decimal>.Failure("Выбранный тариф Яндекса недоступен для этого адреса. Пересчитайте доставку.");
            if (Math.Round(current.Price, 2) != Math.Round(expectedCost, 2))
                return Result<decimal>.Failure("Стоимость доставки Яндекса изменилась. Пересчитайте доставку перед оплатой.");

            return Result<decimal>.Success(current.Price);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return Result<decimal>.Failure("Не удалось подтвердить стоимость доставки Яндекса. Попробуйте ещё раз.");
        }
    }

    private async Task<List<DeliveryOptionDto>> GetOffersAsync(GeocodedAddress destination, decimal weightKg, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, OffersUrl)
        {
            Content = JsonContent.Create(new
            {
                items = new[]
                {
                    new
                    {
                        quantity = 1,
                        size = new { height = 0.1, length = 0.1, width = 0.1 },
                        weight = weightKg,
                        pickup_point = 1,
                        dropoff_point = 2,
                    }
                },
                route_points = new[]
                {
                    new
                    {
                        id = 1,
                        coordinates = new[] { _originLongitude, _originLatitude },
                        fullname = _originAddress,
                    },
                    new
                    {
                        id = 2,
                        coordinates = new[] { destination.Longitude, destination.Latitude },
                        fullname = destination.FullName,
                    }
                },
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _token);
        request.Headers.AcceptLanguage.Add(new StringWithQualityHeaderValue("ru"));

        using var response = await _http.SendAsync(request, ct);
        if (response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict or HttpStatusCode.NotFound)
            return [];
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        return ParseOffers(json).OrderBy(o => o.Price).Take(5).ToList();
    }

    private async Task<GeocodedAddress?> GeocodeAsync(string address, CancellationToken ct)
    {
        var query = Uri.EscapeDataString(address);
        using var request = new HttpRequestMessage(HttpMethod.Get,
            $"{_geocoderUrl}?q={query}&format=jsonv2&limit=1&countrycodes=ru&accept-language=ru");
        request.Headers.UserAgent.ParseAdd("EcoElement/1.0 (https://eco-element10.ru)");
        using var response = await _http.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (json.ValueKind != JsonValueKind.Array || json.GetArrayLength() == 0)
            return null;

        var place = json[0];
        if (!place.TryGetProperty("lon", out var lon) || !place.TryGetProperty("lat", out var lat)
            || !double.TryParse(lon.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var longitude)
            || !double.TryParse(lat.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var latitude)
            || longitude is < -180 or > 180 || latitude is < -90 or > 90)
            return null;
        var fullName = place.TryGetProperty("display_name", out var displayName) ? displayName.GetString() : null;
        return new GeocodedAddress(longitude, latitude, string.IsNullOrWhiteSpace(fullName) ? address : fullName);
    }

    private string DestinationQuery(string city, string? address)
    {
        if (string.IsNullOrWhiteSpace(address))
            return city.Trim();
        return address.Contains(_originCity, StringComparison.OrdinalIgnoreCase)
            ? address.Trim()
            : $"{_originCity}, {address.Trim()}";
    }

    private bool IsOriginCity(string? city) =>
        string.Equals(NormalizeCity(city), NormalizeCity(_originCity), StringComparison.OrdinalIgnoreCase);

    private static string NormalizeCity(string? city)
    {
        var value = city?.Trim() ?? "";
        return value.StartsWith("г.", StringComparison.OrdinalIgnoreCase) ? value[2..].Trim() : value;
    }

    private static double Number(string? value, double fallback) =>
        double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out var number)
        && double.IsFinite(number) && number is >= -180 and <= 180 ? number : fallback;

    private static IEnumerable<DeliveryOptionDto> ParseOffers(JsonElement response)
    {
        if (response.ValueKind != JsonValueKind.Object || !response.TryGetProperty("offers", out var offers)
            || offers.ValueKind != JsonValueKind.Array)
            yield break;

        foreach (var offer in offers.EnumerateArray())
        {
            if (!offer.TryGetProperty("price", out var details) || details.ValueKind != JsonValueKind.Object)
                continue;
            var parsed = ReadPrice(details, "total_price_with_vat") ?? ReadPrice(details, "total_price");
            if (parsed is null or <= 0)
                continue;

            var taxiClass = offer.TryGetProperty("taxi_class", out var taxi) ? taxi.GetString() : null;
            yield return new DeliveryOptionDto
            {
                Provider = "Яндекс",
                Name = $"Яндекс Доставка ({TaxiClassName(taxiClass)})",
                Price = parsed.Value,
                DeliveryDays = GetDeliveryDays(offer),
                TaxiClass = string.IsNullOrWhiteSpace(taxiClass) ? "courier" : taxiClass,
            };
        }
    }

    private static decimal? ReadPrice(JsonElement details, string property)
    {
        if (!details.TryGetProperty(property, out var value))
            return null;
        return value.ValueKind switch
        {
            JsonValueKind.String => decimal.TryParse(value.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed) ? parsed : null,
            JsonValueKind.Number => value.TryGetDecimal(out var parsed) ? parsed : null,
            _ => null,
        };
    }

    private static string TaxiClassName(string? taxiClass) => taxiClass switch
    {
        "express" => "экспресс",
        "cargo" => "грузовая",
        _ => "курьер",
    };

    private static string GetDeliveryDays(JsonElement offer)
    {
        if (!offer.TryGetProperty("delivery_interval", out var interval)
            || !interval.TryGetProperty("from", out var from)
            || !interval.TryGetProperty("to", out var to)
            || !DateTimeOffset.TryParse(from.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var fromAt)
            || !DateTimeOffset.TryParse(to.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var toAt))
            return "Срок уточняется";

        var days = Math.Max(1, (int)Math.Ceiling((toAt - fromAt).TotalDays));
        return $"до {days} дн.";
    }

    private sealed record GeocodedAddress(double Longitude, double Latitude, string FullName);
}
