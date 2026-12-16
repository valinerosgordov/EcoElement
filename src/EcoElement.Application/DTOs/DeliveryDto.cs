namespace EcoElement.Application.DTOs;

public sealed record CdekCityDto
{
    public required int Code { get; init; }
    public required string City { get; init; }
    public string? Region { get; init; }
    public string? SubRegion { get; init; }
}

public sealed record DeliveryPointDto
{
    public required string Code { get; init; }
    public required string Name { get; init; }
    public required string Address { get; init; }
    public string? Phone { get; init; }
    public string? WorkSchedule { get; init; }
    public string Provider { get; init; } = "";
    public int? CityCode { get; init; }
    public string? Type { get; init; }
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
}

public sealed record DeliveryCalcRequestDto
{
    public required string City { get; init; }
    public decimal Weight { get; init; } = 0.5m;
}

public sealed record DeliveryOptionDto
{
    public required string Provider { get; init; }
    public required string Name { get; init; }
    public decimal Price { get; init; }
    public string? DeliveryDays { get; init; }
    public int? TariffCode { get; init; }
    public int? DeliveryMode { get; init; }
    public int? CityCode { get; init; }
    public string? TaxiClass { get; init; }
}

public sealed record YandexSelectionDto
{
    public string? City { get; init; }
    public string? Address { get; init; }
    public string? TaxiClass { get; init; }
    public string? PointId { get; init; }
}

public sealed record CdekSelectionDto
{
    public int TariffCode { get; init; }
    public int DeliveryMode { get; init; }
    public int CityCode { get; init; }
    public string? PointCode { get; init; }
    public string? Address { get; init; }
}

public sealed record OrderDeliveryDto
{
    public string Provider { get; init; } = "СДЭК";
    public string? RecipientName { get; init; }
    public int TariffCode { get; init; }
    public int DeliveryMode { get; init; }
    public int CityCode { get; init; }
    public string? PointCode { get; init; }
    public required string Address { get; init; }
    public required string Status { get; init; }
    public string? TrackingNumber { get; init; }
    public string? Error { get; init; }
}
