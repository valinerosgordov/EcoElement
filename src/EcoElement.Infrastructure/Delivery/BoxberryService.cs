using System.Net.Http.Json;
using System.Text.Json;
using EcoElement.Application.DTOs;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class BoxberryService
{
    private readonly HttpClient _http;
    private readonly string _token;
    private readonly string _apiUrl;

    public BoxberryService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _token = config["Boxberry:Token"] ?? "";
        _apiUrl = config["Boxberry:ApiUrl"] ?? "https://api.boxberry.ru/json.php";
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightGrams, CancellationToken ct = default)
    {
        var cityCode = await GetCityCodeAsync(cityName, ct);
        if (cityCode is null) return [];

        var url = $"{_apiUrl}?token={_token}&method=DeliveryCosts&d_city1=30&d_city2={cityCode}&weight={weightGrams}&ordersum=0&deliverysum=0&targetstart={cityCode}";
        var resp = await _http.GetAsync(url, ct);
        if (!resp.IsSuccessStatusCode) return [];

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        var results = new List<DeliveryOptionDto>();

        if (json.TryGetProperty("price", out var price))
        {
            var deliveryDays = json.TryGetProperty("delivery_period", out var dp) ? dp.GetString() : null;

            results.Add(new DeliveryOptionDto
            {
                Provider = "Boxberry",
                Name = "Доставка до пункта выдачи",
                Price = decimal.TryParse(price.GetString(), out var p) ? p : 0,
                DeliveryDays = deliveryDays is not null ? $"{deliveryDays} дн." : null,
            });
        }

        return results;
    }

    public async Task<List<DeliveryPointDto>> GetPickupPointsAsync(string cityName, CancellationToken ct = default)
    {
        var cityCode = await GetCityCodeAsync(cityName, ct);
        if (cityCode is null) return [];

        var url = $"{_apiUrl}?token={_token}&method=ListPoints&CityCode={cityCode}&prepaid=0";
        var resp = await _http.GetAsync(url, ct);
        if (!resp.IsSuccessStatusCode) return [];

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        var points = new List<DeliveryPointDto>();

        if (json.ValueKind == JsonValueKind.Array)
        {
            foreach (var p in json.EnumerateArray().Take(20))
            {
                points.Add(new DeliveryPointDto
                {
                    Code = p.TryGetProperty("Code", out var c) ? c.GetString() ?? "" : "",
                    Name = p.TryGetProperty("Name", out var n) ? n.GetString() ?? "" : "",
                    Address = p.TryGetProperty("Address", out var a) ? a.GetString() ?? "" : "",
                    Phone = p.TryGetProperty("Phone", out var ph) ? ph.GetString() : null,
                    WorkSchedule = p.TryGetProperty("WorkShedule", out var ws) ? ws.GetString() : null,
                    Provider = "Boxberry",
                });
            }
        }

        return points;
    }

    private async Task<string?> GetCityCodeAsync(string cityName, CancellationToken ct)
    {
        var url = $"{_apiUrl}?token={_token}&method=ListCities&CountryCode=643";
        var resp = await _http.GetAsync(url, ct);
        if (!resp.IsSuccessStatusCode) return null;

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (json.ValueKind != JsonValueKind.Array) return null;

        foreach (var city in json.EnumerateArray())
        {
            if (city.TryGetProperty("Name", out var name) &&
                name.GetString()?.Contains(cityName, StringComparison.OrdinalIgnoreCase) == true)
            {
                return city.TryGetProperty("Code", out var code) ? code.GetString() : null;
            }
        }

        return null;
    }
}
