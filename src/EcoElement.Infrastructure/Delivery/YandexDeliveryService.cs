using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class YandexDeliveryService : IYandexCheckout
{
    private const string OffersUrl = "https://b2b.taxi.yandex.net/b2b/cargo/integration/v2/offers/calculate";
    private const string PlatformUrl = "https://b2b-authproxy.taxi.yandex.net";
    private readonly HttpClient _http;
    private readonly IConfiguration _config;
    private readonly string _token;
    private readonly string _geocoderUrl;
    private readonly string _originAddress;
    private readonly string _originCity;
    private readonly double _originLongitude;
    private readonly double _originLatitude;

    public YandexDeliveryService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;
        _token = config["YandexDelivery:Token"]?.Trim() ?? "";
        _geocoderUrl = config["YandexDelivery:GeocoderUrl"] ?? "https://nominatim.openstreetmap.org/search";
        _originAddress = config["YandexDelivery:Origin:Address"] ?? "Москва, Окружной проезд, 15";
        _originCity = config["YandexDelivery:Origin:City"] ?? "Москва";
        _originLongitude = Number(config["YandexDelivery:Origin:Longitude"], 37.7416375);
        _originLatitude = Number(config["YandexDelivery:Origin:Latitude"], 55.7887553);
        _sourceStation = string.IsNullOrWhiteSpace(config["YandexDelivery:PlatformStationId"])
            ? "019a52e5eb1b70d6a35ee3700e7a0294"
            : config["YandexDelivery:PlatformStationId"]!.Trim();
    }

    private readonly string _sourceStation;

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

    private static string? Text(JsonElement element, string name) =>
        element.ValueKind == JsonValueKind.Object && element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;

    private static double? Coordinate(JsonElement element, string property, double min, double max) =>
        element.ValueKind == JsonValueKind.Object && element.TryGetProperty(property, out var value)
        && value.TryGetDouble(out var coordinate) && double.IsFinite(coordinate) && coordinate >= min && coordinate <= max
            ? coordinate : null;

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

    public async Task<List<DeliveryPointDto>> ListPickupPointsAsync(string city, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_token) || city.Trim().Length < 2) return [];
        try
        {
        var detected = await PlatformAsync(HttpMethod.Post, "/api/b2b/platform/location/detect", new { location = city.Trim() }, ct).ConfigureAwait(false);
        if (!detected.TryGetProperty("variants", out var variants) || variants.ValueKind != JsonValueKind.Array || variants.GetArrayLength() == 0) return [];
        var geo = variants[0].TryGetProperty("geo_id", out var geoId) && geoId.TryGetInt32(out var geoCode) ? geoCode : 0;
        if (geo <= 0) return [];
        var listed = await PlatformAsync(HttpMethod.Post, "/api/b2b/platform/pickup-points/list", new { geo_id = geo }, ct).ConfigureAwait(false);
        if (!listed.TryGetProperty("points", out var points) || points.ValueKind != JsonValueKind.Array) return [];
        var result = new List<DeliveryPointDto>();
        foreach (var point in points.EnumerateArray())
        {
            if (result.Count >= 250) break;
            var id = Text(point, "id");
            if (string.IsNullOrWhiteSpace(id) || string.Equals(id, _sourceStation, StringComparison.OrdinalIgnoreCase)) continue;
            var address = point.TryGetProperty("address", out var location) ? Text(location, "full_address") : null;
            var type = Text(point, "type") == "terminal" ? "POSTAMAT" : "PVZ";
            var position = point.TryGetProperty("position", out var geoPoint) ? geoPoint : default;
            result.Add(new DeliveryPointDto
            {
                Code = id, Name = Text(point, "name") ?? (type == "POSTAMAT" ? "Постамат Яндекса" : "Пункт выдачи Яндекса"),
                Address = address ?? "", Provider = "Яндекс", Type = type,
                Latitude = Coordinate(position, "latitude", -90, 90), Longitude = Coordinate(position, "longitude", -180, 180),
            });
        }
        return result;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return [];
        }
    }

    public async Task<Result<YandexPickupDto>> ValidatePickupAsync(string pointId, decimal expectedCost, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_token) || string.IsNullOrWhiteSpace(_sourceStation))
            return Result<YandexPickupDto>.Failure("Доставка Яндексом временно недоступна");
        if (string.IsNullOrWhiteSpace(pointId))
            return Result<YandexPickupDto>.Failure("Выберите пункт выдачи Яндекса");
        try
        {
            var quote = await QuotePickupAsync(pointId, ct).ConfigureAwait(false);
            if (quote is null)
                return Result<YandexPickupDto>.Failure("Не удалось рассчитать доставку в выбранный пункт Яндекса");
            if (Math.Round(quote.Price, 2) != Math.Round(expectedCost, 2))
                return Result<YandexPickupDto>.Failure("Стоимость доставки Яндекса изменилась. Пересчитайте доставку перед оплатой.");
            return Result<YandexPickupDto>.Success(quote);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return Result<YandexPickupDto>.Failure("Не удалось подтвердить стоимость доставки Яндекса. Попробуйте ещё раз.");
        }
    }

    public async Task<YandexPickupDto?> QuotePickupAsync(string pointId, CancellationToken ct = default)
    {
        try
        {
        var json = await PlatformAsync(HttpMethod.Post, "/api/b2b/platform/pricing-calculator", new
        {
            source = new { platform_station_id = _sourceStation },
            destination = new { platform_station_id = pointId },
            tariff = "self_pickup",
            total_weight = 1000,
            total_assessed_price = 100000,
            client_price = 0,
            payment_method = "already_paid",
            places = new[] { new { physical_dims = new { weight_gross = 1000, dx = 10, dy = 10, dz = 10 } } },
        }, ct).ConfigureAwait(false);
        var raw = Text(json, "pricing_total");
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var number = new string(raw.TakeWhile(c => char.IsDigit(c) || c is '.' or ',').ToArray()).Replace(',', '.');
        if (!decimal.TryParse(number, NumberStyles.Number, CultureInfo.InvariantCulture, out var price) || price <= 0) return null;
        var days = json.TryGetProperty("delivery_days", out var dayValue) && dayValue.TryGetInt32(out var parsedDays) ? parsedDays : 0;
        var points = await PlatformAsync(HttpMethod.Post, "/api/b2b/platform/pickup-points/list", new { pickup_point_ids = new[] { pointId } }, ct).ConfigureAwait(false);
        var address = "";
        if (points.TryGetProperty("points", out var list) && list.ValueKind == JsonValueKind.Array && list.GetArrayLength() > 0 && list[0].TryGetProperty("address", out var location))
            address = Text(location, "full_address") ?? "";
        return new YandexPickupDto(pointId, address, price, days);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return null;
        }
    }

    public async Task<Result<string>> CreatePickupRequestAsync(Order order, CancellationToken ct = default)
    {
        var delivery = order.Delivery;
        if (delivery is null || string.IsNullOrWhiteSpace(delivery.PointCode) || string.IsNullOrWhiteSpace(_sourceStation))
            return Result<string>.Failure("Не выбран пункт выдачи Яндекса");
        var fullName = (delivery.RecipientName ?? order.GuestName ?? "").Trim();
        var parts = fullName.Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
        var first = parts.Length == 2 ? parts[1] : fullName;
        var last = parts.Length == 2 ? parts[0] : "";
        var barcode = $"eco-{order.Id}";
        var items = order.Items.Select(item => new
        {
            count = item.Quantity,
            name = item.Product?.Name ?? $"Товар {item.ProductId}",
            article = item.ProductId.ToString(CultureInfo.InvariantCulture),
            place_barcode = barcode,
            billing_details = new
            {
                inn = _config["Cdek:Sender:Inn"] ?? "5020064925",
                nds = 0,
                unit_price = (int)Math.Round(item.UnitPrice * 100m, MidpointRounding.AwayFromZero),
                assessed_unit_price = (int)Math.Round(item.UnitPrice * 100m, MidpointRounding.AwayFromZero),
            },
        }).ToArray();
        var body = new
        {
            info = new { operator_request_id = barcode },
            source = new { platform_station = new { platform_id = _sourceStation } },
            destination = new { type = "platform_station", platform_station = new { platform_id = delivery.PointCode } },
            items,
            places = new[] { new { barcode, physical_dims = new { weight_gross = 1000, dx = 10, dy = 10, dz = 10 } } },
            billing_info = new { payment_method = "already_paid", delivery_cost = (int)Math.Round(order.DeliveryCost * 100m, MidpointRounding.AwayFromZero) },
            recipient_info = new { first_name = first, last_name = last, phone = order.Phone, email = order.GuestEmail ?? order.User?.Email },
            last_mile_policy = "self_pickup",
            particular_items_refuse = false,
        };
        try
        {
            var json = await PlatformAsync(HttpMethod.Post, "/api/b2b/platform/request/create", body, ct).ConfigureAwait(false);
            var id = Text(json, "request_id") ?? Text(json, "request_code");
            if (!string.IsNullOrWhiteSpace(id)) return Result<string>.Success(id);
            var message = json.TryGetProperty("message", out var error) ? error.GetString() : null;
            return Result<string>.Failure(string.IsNullOrWhiteSpace(message) ? "Яндекс не принял заявку" : message);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return Result<string>.Failure("Не удалось создать заявку Яндекс Доставки");
        }
    }

    private async Task<JsonElement> PlatformAsync(HttpMethod method, string path, object body, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(method, PlatformUrl + path) { Content = JsonContent.Create(body) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _token);
        request.Headers.AcceptLanguage.Add(new StringWithQualityHeaderValue("ru"));
        using var response = await _http.SendAsync(request, ct).ConfigureAwait(false);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
        if (!response.IsSuccessStatusCode) return json;
        return json;
    }

    private sealed record GeocodedAddress(double Longitude, double Latitude, string FullName);
}
