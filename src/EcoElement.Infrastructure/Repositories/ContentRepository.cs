using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class ContentRepository(AppDbContext db) : IContentRepository
{
    public async Task<IReadOnlyList<Certificate>> GetCertificatesAsync(CancellationToken ct = default)
    {
        return await db.Certificates.OrderBy(c => c.Title).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Promotion>> GetActivePromotionsAsync(CancellationToken ct = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        return await db.Promotions
            .Where(p => p.IsActive && p.StartDate <= today && p.EndDate >= today)
            .OrderByDescending(p => p.StartDate)
            .ToListAsync(ct);
    }
}
