using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IPromoCodeRepository
{
    Task<List<PromoCode>> GetAllAsync(CancellationToken ct = default);
    Task<PromoCode?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<PromoCode?> GetByCodeAsync(string code, CancellationToken ct = default);
    Task<PromoCode> AddAsync(PromoCode promoCode, CancellationToken ct = default);
    Task UpdateAsync(PromoCode promoCode, CancellationToken ct = default);
    Task<bool> TryReserveUsageAsync(PromoCode validatedPromo, DateTime now, CancellationToken ct = default);
    Task DeleteAsync(PromoCode promoCode, CancellationToken ct = default);
}
