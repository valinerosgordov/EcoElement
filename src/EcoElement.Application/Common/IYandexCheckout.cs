using EcoElement.Application.DTOs;

namespace EcoElement.Application.Common;

public interface IYandexCheckout
{
    Task<Result<decimal>> ValidateAsync(YandexSelectionDto selection, decimal expectedCost, CancellationToken ct = default);
}
