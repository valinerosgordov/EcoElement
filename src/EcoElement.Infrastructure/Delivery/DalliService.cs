using System.Globalization;
using EcoElement.Application.DTOs;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

/// <summary>
/// Dalli delivery — courier across Moscow, St. Petersburg, Moscow and Leningrad regions.
/// NOTE: live rate calculation needs the client's Dalli API contract + token. Until that
/// is wired, this returns a config-driven base rate (Dalli:BaseRate, default 370 ₽) for
/// supported regions so checkout works end-to-end. When the Dalli API is available,
/// switch registration to AddHttpClient and implement the real request here.
/// </summary>
public sealed class DalliService(IConfiguration config)
{
    private static readonly string[] SupportedRegions =
        ["москв", "санкт-петербург", "спб", "петербург", "московск", "ленинградск"];

    private readonly decimal _baseRate =
        decimal.TryParse(config["Dalli:BaseRate"], NumberStyles.Number, CultureInfo.InvariantCulture, out var rate)
            ? rate
            : 370m;

    public Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightKg, CancellationToken ct = default)
    {
        var supported = !string.IsNullOrWhiteSpace(cityName)
            && SupportedRegions.Any(r => cityName.Contains(r, StringComparison.OrdinalIgnoreCase));

        List<DeliveryOptionDto> options = supported
            ?
            [
                new DeliveryOptionDto
                {
                    Provider = "Dalli",
                    Name = "Курьерская доставка",
                    Price = _baseRate,
                    DeliveryDays = "1–3 дн.",
                },
            ]
            : [];

        return Task.FromResult(options);
    }
}
