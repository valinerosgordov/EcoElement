using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class SiteTextRepository(AppDbContext db) : ISiteTextRepository
{
    public Task<List<SiteText>> GetAllAsync(CancellationToken ct = default) =>
        db.SiteTexts.OrderBy(t => t.Key).ToListAsync(ct);

    public Task<SiteText?> GetByKeyAsync(string key, CancellationToken ct = default) =>
        db.SiteTexts.FirstOrDefaultAsync(t => t.Key == key, ct);

    public Task<Dictionary<string, string>> GetMapAsync(CancellationToken ct = default) =>
        db.SiteTexts.ToDictionaryAsync(t => t.Key, t => t.Value, ct);

    public async Task UpsertAsync(string key, string value, CancellationToken ct = default)
    {
        var text = await db.SiteTexts.FirstOrDefaultAsync(t => t.Key == key, ct);
        if (text is null)
        {
            db.SiteTexts.Add(new SiteText { Key = key, Value = value, UpdatedAt = DateTime.UtcNow });
        }
        else
        {
            text.Value = value;
            text.UpdatedAt = DateTime.UtcNow;
        }
        await db.SaveChangesAsync(ct);
    }
}
