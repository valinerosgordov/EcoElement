using System.Net.Http.Json;
using System.Text.Json;
using EcoElement.Application.DTOs;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class CdekService
{
    // The typed HttpClient registers this service as transient, so the OAuth token is
    // cached statically (shared across instances) with single-flight to avoid a token
    // fetch on every request and a thundering herd under concurrent checkout.
    private static string? _token;
    private static DateTime _tokenExpiry;
    private static readonly SemaphoreSlim TokenLock = new(1, 1);

    private readonly HttpClient _http;
    private readonly string _clientId;
    private readonly string _clientSecret;

    public CdekService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _clientId = config["Cdek:ClientId"] ?? "";
        _clientSecret = config["Cdek:ClientSecret"] ?? "";
    }

    private async Task EnsureTokenAsync(CancellationToken ct)
    {
        // Refresh 5 minutes BEFORE expiry (not 5 minutes after — the old condition let an
        // already-expired token through).
        if (_token is not null && _tokenExpiry > DateTime.UtcNow.AddMinutes(5))
            return;

        await TokenLock.WaitAsync(ct);
        try
        {
            if (_token is not null && _tokenExpiry > DateTime.UtcNow.AddMinutes(5))
                return;

            var form = new FormUrlEncodedContent([
                new("grant_type", "client_credentials"),
                new("client_id", _clientId),
                new("client_secret", _clientSecret),
            ]);

            var resp = await _http.PostAsync("https://api.cdek.ru/v2/oauth/token", form, ct);
            resp.EnsureSuccessStatusCode();
            var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
            _token = json.GetProperty("access_token").GetString();
            _tokenExpiry = DateTime.UtcNow.AddSeconds(json.GetProperty("expires_in").GetInt32());
        }
        finally
        {
            TokenLock.Release();
        }
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightKg, CancellationToken ct = default)
    {
        await EnsureTokenAsync(ct);

        var cityCode = await GetCityCodeAsync(cityName, ct);
        if (cityCode is null) return [];

        var request = new HttpRequestMessage(HttpMethod.Post, "https://api.cdek.ru/v2/calculator/tarifflist")
        {
            Content = JsonContent.Create(new
            {
                from_location = new { code = 270 }, // Новосибирск
                to_location = new { code = cityCode },
                packages = new[] { new { weight = (int)(weightKg * 1000), length = 20, width = 15, height = 10 } },
            }),
        };
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _token);

        var resp = await _http.SendAsync(request, ct);
        if (!resp.IsSuccessStatusCode) return [];

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        var results = new List<DeliveryOptionDto>();

        if (json.TryGetProperty("tariff_codes", out var tariffs))
        {
            // Collect all, then sort by price (cheapest first), take top 5
            var allTariffs = new List<DeliveryOptionDto>();
            foreach (var t in tariffs.EnumerateArray())
            {
                allTariffs.Add(new DeliveryOptionDto
                {
                    Provider = "СДЭК",
                    Name = t.TryGetProperty("tariff_name", out var n) ? n.GetString() ?? "Доставка" : "Доставка",
                    Price = t.TryGetProperty("delivery_sum", out var p) ? p.GetDecimal() : 0,
                    DeliveryDays = t.TryGetProperty("period_min", out var min) && t.TryGetProperty("period_max", out var max)
                        ? $"{min.GetInt32()}-{max.GetInt32()} дн."
                        : null,
                });
            }

            results.AddRange(allTariffs.OrderBy(t => t.Price).Take(5));
        }

        return results;
    }

    public async Task<List<DeliveryPointDto>> GetPickupPointsAsync(string cityName, CancellationToken ct = default)
    {
        await EnsureTokenAsync(ct);

        var cityCode = await GetCityCodeAsync(cityName, ct);
        if (cityCode is null) return [];

        var request = new HttpRequestMessage(HttpMethod.Get, $"https://api.cdek.ru/v2/deliverypoints?city_code={cityCode}&type=PVZ&size=20");
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _token);

        var resp = await _http.SendAsync(request, ct);
        if (!resp.IsSuccessStatusCode) return [];

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        var points = new List<DeliveryPointDto>();

        foreach (var p in json.EnumerateArray().Take(20))
        {
            points.Add(new DeliveryPointDto
            {
                Code = p.TryGetProperty("code", out var c) ? c.GetString() ?? "" : "",
                Name = p.TryGetProperty("name", out var n) ? n.GetString() ?? "" : "",
                Address = p.TryGetProperty("location", out var loc) && loc.TryGetProperty("address_full", out var a) ? a.GetString() ?? "" : "",
                Phone = p.TryGetProperty("phones", out var ph) && ph.GetArrayLength() > 0 ? ph[0].GetProperty("number").GetString() : null,
                WorkSchedule = p.TryGetProperty("work_time", out var wt) ? wt.GetString() : null,
                Provider = "СДЭК",
            });
        }

        return points;
    }

    private async Task<int?> GetCityCodeAsync(string cityName, CancellationToken ct)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, $"https://api.cdek.ru/v2/location/cities?city={Uri.EscapeDataString(cityName)}&size=1");
        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _token);

        var resp = await _http.SendAsync(request, ct);
        if (!resp.IsSuccessStatusCode) return null;

        var json = await resp.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (json.GetArrayLength() == 0) return null;

        return json[0].GetProperty("code").GetInt32();
    }
}