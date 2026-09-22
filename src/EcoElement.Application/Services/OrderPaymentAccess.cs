using EcoElement.Application.Common;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class OrderPaymentAccess(IOrderRepository orders)
{
    public async Task<bool> CanAccessAsync(int orderId, int? userId, bool isAdmin, string? token, CancellationToken ct = default)
    {
        var order = await orders.GetByIdAsync(orderId, ct).ConfigureAwait(false);
        return order is not null && (isAdmin
            || (userId.HasValue && order.UserId == userId)
            || OrderPaymentToken.Matches(token, order.PaymentAccessTokenHash));
    }
}
