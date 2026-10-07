using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class PromoCodeRepository(AppDbContext db) : IPromoCodeRepository
{
    public Task<List<PromoCode>> GetAllAsync(CancellationToken ct = default) => db.PromoCodes.AsNoTracking().OrderByDescending(x => x.Id).ToListAsync(ct);
    public Task<PromoCode?> GetByIdAsync(int id, CancellationToken ct = default) => db.PromoCodes.FirstOrDefaultAsync(x => x.Id == id, ct);
    public Task<PromoCode?> GetByCodeAsync(string code, CancellationToken ct = default) => db.PromoCodes.FirstOrDefaultAsync(x => x.Code == code, ct);
    public async Task<PromoCode> AddAsync(PromoCode promoCode, CancellationToken ct = default) { db.PromoCodes.Add(promoCode); await db.SaveChangesAsync(ct); return promoCode; }
    public async Task UpdateAsync(PromoCode promoCode, CancellationToken ct = default)
    {
        // Editing the terms must never overwrite usage reserved by another checkout.
        await db.PromoCodes.Where(x => x.Id == promoCode.Id).ExecuteUpdateAsync(setters => setters
            .SetProperty(x => x.Code, promoCode.Code)
            .SetProperty(x => x.Description, promoCode.Description)
            .SetProperty(x => x.DiscountPercent, promoCode.DiscountPercent)
            .SetProperty(x => x.DiscountAmount, promoCode.DiscountAmount)
            .SetProperty(x => x.MinimumOrderAmount, promoCode.MinimumOrderAmount)
            .SetProperty(x => x.StartsAt, promoCode.StartsAt)
            .SetProperty(x => x.EndsAt, promoCode.EndsAt)
            .SetProperty(x => x.IsActive, promoCode.IsActive)
            .SetProperty(x => x.UsageLimit, promoCode.UsageLimit), ct);
        await db.Entry(promoCode).ReloadAsync(ct);
    }

    public async Task<bool> TryReserveUsageAsync(PromoCode validatedPromo, DateTime now, CancellationToken ct = default)
    {
        // Require the terms used to calculate the order total to still be current.
        var affected = await db.PromoCodes.Where(x => x.Id == validatedPromo.Id
            && x.Code == validatedPromo.Code && x.IsActive
            && x.DiscountPercent == validatedPromo.DiscountPercent
            && x.DiscountAmount == validatedPromo.DiscountAmount
            && x.MinimumOrderAmount == validatedPromo.MinimumOrderAmount
            && x.StartsAt == validatedPromo.StartsAt && x.EndsAt == validatedPromo.EndsAt
            && x.UsageLimit == validatedPromo.UsageLimit
            && (!x.StartsAt.HasValue || x.StartsAt <= now)
            && (!x.EndsAt.HasValue || x.EndsAt >= now)
            && (!x.UsageLimit.HasValue || x.UsedCount < x.UsageLimit))
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.UsedCount, x => x.UsedCount + 1), ct);
        return affected == 1;
    }
    public async Task DeleteAsync(PromoCode promoCode, CancellationToken ct = default) { db.PromoCodes.Remove(promoCode); await db.SaveChangesAsync(ct); }
}
