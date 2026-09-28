using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json;
using EcoElement.Application.DTOs;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class YandexDeliveryService
{
    private readonly HttpClient _http;
    private readonly string _token;

    public YandexDeliveryService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _token = config["YandexDelivery:Token"] ?? "";
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightKg, CancellationToken ct = default)
    {
        var results = new List<DeliveryOptionDto>();
        var coordinates = GetCityCoordinates(cityName);
        if (coordinates is null)
            return results;

        try
        {
            // The offers endpoint returns selectable delivery options. check-price only
            // gives a preliminary estimate and may return suitable_offer_not_found for
            // routes that still have valid local offers.
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://b2b.taxi.yandex.net/b2b/cargo/integration/v2/offers/calculate")
            {
                Content = JsonContent.Create(new
                {
                    items = new[]
                    {
                        new
                        {
                            quantity = 1,
                            size = new { height = 0.1, length = 0.2, width = 0.15 },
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
                            coordinates = new[] { 82.9346f, 55.0084f }, // Новосибирск
                            fullname = "Новосибирск",
                        },
                        new
                        {
                            id = 2,
                            coordinates,
                            fullname = cityName,
                        }
                    },
                }),
            };
            request.Headers.Add("Authorization", $"Bearer {_token}");
            request.Headers.Add("Accept-Language", "ru");

            using var resp = await _http.SendAsync(request, ct);
            if (!resp.IsSuccessStatusCode) return results;

            var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);

            foreach (var offer in ParseOffers(json).Take(5))
            {
                results.Add(new DeliveryOptionDto
                {
                    Provider = "Яндекс",
                    Name = $"Яндекс Доставка ({offer.TaxiClass})",
                    Price = offer.Price,
                    DeliveryDays = offer.DeliveryDays,
                });
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Rethrow so the endpoint's SafeCalculateAsync logs this provider's failure
            // instead of silently returning zero options (which hid a broken integration).
            throw new HttpRequestException($"Yandex delivery calculation failed: {ex.Message}", ex);
        }

        return results;
    }

    private static IEnumerable<(decimal Price, string TaxiClass, string DeliveryDays)> ParseOffers(JsonElement response)
    {
        if (response.ValueKind != JsonValueKind.Object || !response.TryGetProperty("offers", out var offers) || offers.ValueKind != JsonValueKind.Array)
            yield break;

        foreach (var offer in offers.EnumerateArray())
        {
            if (!offer.TryGetProperty("price", out var details) || details.ValueKind != JsonValueKind.Object
                || !details.TryGetProperty("total_price", out var total))
                continue;

            var parsed = total.ValueKind switch
            {
                JsonValueKind.String => decimal.TryParse(total.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) ? value : 0,
                JsonValueKind.Number => total.TryGetDecimal(out var value) ? value : 0,
                _ => 0,
            };
            if (parsed <= 0) continue;

            var taxiClass = offer.TryGetProperty("taxi_class", out var taxi) ? taxi.GetString() : null;
            var deliveryDays = GetDeliveryDays(offer);
            yield return (parsed, string.IsNullOrWhiteSpace(taxiClass) ? "курьер" : taxiClass, deliveryDays);
        }
    }

    private static string GetDeliveryDays(JsonElement offer)
    {
        if (!offer.TryGetProperty("delivery_interval", out var interval)
            || !interval.TryGetProperty("from", out var from)
            || !interval.TryGetProperty("to", out var to)
            || !DateTimeOffset.TryParse(from.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var fromAt)
            || !DateTimeOffset.TryParse(to.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var toAt))
            return "1–3 дн.";

        var days = Math.Max(1, (int)Math.Ceiling((toAt - fromAt).TotalDays));
        return $"до {days} дн.";
    }

    private static float[]? GetCityCoordinates(string city)
    {
        if (string.IsNullOrWhiteSpace(city))
            return null;

        // Common Russian cities — lon, lat
        var cities = new Dictionary<string, float[]>(StringComparer.OrdinalIgnoreCase)
        {
            ["Москва"] = [37.6173f, 55.7558f],
            ["Moscow"] = [37.6173f, 55.7558f],
            ["Санкт-Петербург"] = [30.3351f, 59.9343f],
            ["Новосибирск"] = [82.9346f, 55.0084f],
            ["Екатеринбург"] = [60.6122f, 56.8519f],
            ["Казань"] = [49.1221f, 55.7887f],
            ["Нижний Новгород"] = [43.9361f, 56.2965f],
            ["Красноярск"] = [92.8932f, 56.0153f],
            ["Челябинск"] = [61.4029f, 55.1644f],
            ["Самара"] = [50.1500f, 53.1959f],
            ["Уфа"] = [55.9579f, 54.7388f],
            ["Ростов-на-Дону"] = [39.7015f, 47.2357f],
            ["Краснодар"] = [38.9760f, 45.0355f],
            ["Омск"] = [73.3686f, 54.9885f],
            ["Воронеж"] = [39.2006f, 51.6755f],
            ["Пермь"] = [56.2502f, 58.0105f],
            ["Волгоград"] = [44.5133f, 48.7080f],
            ["Томск"] = [84.9480f, 56.4977f],
            ["Тюмень"] = [68.2570f, 57.1522f],
            ["Иркутск"] = [104.2964f, 52.2978f],
            ["Барнаул"] = [83.7636f, 53.3548f],
            ["Владивосток"] = [131.8855f, 43.1332f],
            ["Хабаровск"] = [135.0823f, 48.4827f],
            ["Сочи"] = [39.7303f, 43.6028f],
        };

        return cities.TryGetValue(city.Trim(), out var coords) ? coords : null;
    }
}
