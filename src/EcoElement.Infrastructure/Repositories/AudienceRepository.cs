using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class AudienceRepository(AppDbContext db) : IAudienceRepository
{
    public Task<List<AudienceProduct>> GetAllAsync(CancellationToken ct = default) =>
        db.AudienceProducts
            .AsNoTracking()
            .Include(a => a.Product)
            .OrderBy(a => a.AudienceKey)
            .ThenBy(a => a.SortOrder)
            .ToListAsync(ct);

    public async Task ReplaceAsync(string audienceKey, IReadOnlyList<int> productIds, CancellationToken ct = default)
    {
        // Replace rather than diff: the admin panel always submits the complete
        // list for one card, so the old rows carry no state worth preserving.
        await db.AudienceProducts
            .Where(a => a.AudienceKey == audienceKey)
            .ExecuteDeleteAsync(ct);

        for (var i = 0; i < productIds.Count; i++)
        {
            db.AudienceProducts.Add(new AudienceProduct
            {
                AudienceKey = audienceKey,
                ProductId = productIds[i],
                SortOrder = i,
            });
        }

        await db.SaveChangesAsync(ct);
    }

    public async Task<HashSet<int>> GetExistingProductIdsAsync(
        IReadOnlyList<int> productIds, CancellationToken ct = default)
    {
        var found = await db.Products
            .AsNoTracking()
            .Where(p => productIds.Contains(p.Id))
            .Select(p => p.Id)
            .ToListAsync(ct);

        return [.. found];
    }
}
