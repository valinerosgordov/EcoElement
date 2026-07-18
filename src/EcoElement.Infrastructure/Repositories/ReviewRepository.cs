using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class ReviewRepository(AppDbContext db) : IReviewRepository
{
    public async Task<IReadOnlyList<Review>> GetApprovedAsync(
        int? productId = null, CancellationToken ct = default)
    {
        var query = db.Reviews.AsNoTracking().Where(r => r.IsApproved);

        if (productId.HasValue)
            query = query.Where(r => r.ProductId == productId.Value);

        return await query.OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Review>> GetAllAsync(CancellationToken ct = default)
    {
        return await db.Reviews.AsNoTracking().OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
    }

    public async Task<Review> AddAsync(Review review, CancellationToken ct = default)
    {
        db.Reviews.Add(review);
        await db.SaveChangesAsync(ct);
        return review;
    }

    public async Task ApproveAsync(int id, CancellationToken ct = default)
    {
        var review = await db.Reviews.FindAsync([id], ct);
        if (review is not null)
        {
            review.IsApproved = true;
            await db.SaveChangesAsync(ct);
        }
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var review = await db.Reviews.FindAsync([id], ct);
        if (review is not null)
        {
            db.Reviews.Remove(review);
            await db.SaveChangesAsync(ct);
        }
    }
}
