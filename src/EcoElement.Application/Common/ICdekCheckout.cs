using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;

namespace EcoElement.Application.Common;

public interface ICdekCheckout
{
    Task<Result<OrderDelivery>> ValidateAsync(CdekSelectionDto selection, decimal expectedCost, CancellationToken ct = default);
}
