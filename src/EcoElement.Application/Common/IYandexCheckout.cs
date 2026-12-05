using EcoElement.Application.DTOs;

namespace EcoElement.Application.Common;

public interface IYandexCheckout
{
    Task<Result<decimal>> ValidateAsync(YandexSelectionDto selection, decimal expectedCost, CancellationToken ct = default);
    Task<Result<YandexPickupDto>> ValidatePickupAsync(string pointId, decimal expectedCost, CancellationToken ct = default);
}

public sealed record YandexPickupDto(string PointId, string Address, decimal Price, int Days);
