using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class InformationSourceRepository(AppDbContext db) : IInformationSourceRepository
{
    public Task<List<InformationSource>> GetActiveAsync(CancellationToken ct = default) =>
        db.InformationSources.AsNoTracking().Where(x => x.IsActive).OrderBy(x => x.SortOrder).ThenBy(x => x.Name).ToListAsync(ct);

    public Task<List<InformationSource>> GetAllAsync(CancellationToken ct = default) =>
        db.InformationSources.AsNoTracking().OrderBy(x => x.SortOrder).ThenBy(x => x.Name).ToListAsync(ct);

    public Task<InformationSource?> GetByIdAsync(int id, CancellationToken ct = default) => db.InformationSources.FirstOrDefaultAsync(x => x.Id == id, ct);
    public async Task<InformationSource> AddAsync(InformationSource source, CancellationToken ct = default) { db.InformationSources.Add(source); await db.SaveChangesAsync(ct); return source; }
    public Task UpdateAsync(InformationSource source, CancellationToken ct = default) { db.InformationSources.Update(source); return db.SaveChangesAsync(ct); }
    public async Task DeleteAsync(InformationSource source, CancellationToken ct = default) { db.InformationSources.Remove(source); await db.SaveChangesAsync(ct); }
}
