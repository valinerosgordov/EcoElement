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
    public Task UpdateAsync(PromoCode promoCode, CancellationToken ct = default) { db.PromoCodes.Update(promoCode); return db.SaveChangesAsync(ct); }
    public async Task DeleteAsync(PromoCode promoCode, CancellationToken ct = default) { db.PromoCodes.Remove(promoCode); await db.SaveChangesAsync(ct); }
}
