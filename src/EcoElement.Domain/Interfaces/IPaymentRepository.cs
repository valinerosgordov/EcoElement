using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IPaymentRepository
{
    Task ReloadAsync(Payment payment, CancellationToken ct = default);
    Task<Payment?> GetByOrderIdAsync(int orderId, CancellationToken ct = default);
    Task<Payment?> GetByGatewayPaymentIdAsync(string gatewayPaymentId, CancellationToken ct = default);
    Task<Dictionary<int, Payment>> GetLatestByOrderIdsAsync(IReadOnlyCollection<int> orderIds, CancellationToken ct = default);
    Task<Payment> AddAsync(Payment payment, CancellationToken ct = default);
    Task<Payment> GetOrAddAttemptAsync(Payment payment, CancellationToken ct = default);
    Task UpdateAsync(Payment payment, CancellationToken ct = default);
}
