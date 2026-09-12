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

        var reviews = await query.OrderByDescending(r => r.CreatedAt).ToListAsync(ct);
        if (!productId.HasValue) return reviews;
        var slug = await db.Products.Where(p => p.Id == productId).Select(p => p.Slug).SingleOrDefaultAsync(ct);
        if (slug is null) return [];
        var groupKey = ReviewProductGroups.ForProduct(slug);
        // The small imported review collection is already exposed in full on /reviews.
        // JSON-backed group membership is evaluated in memory, after approval filtering.
        return reviews.Where(r => r.ProductId == productId || (groupKey != null && r.ProductGroupKeys.Contains(groupKey))).ToList();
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

    public async Task<bool> UpdateGroupsAsync(int id, List<string> keys, CancellationToken ct = default)
    {
        var review = await db.Reviews.FindAsync([id], ct);
        if (review is null) return false;
        review.ProductGroupKeys = keys;
        // Explicit admin reassignment supersedes the legacy single-product link.
        review.ProductId = null;
        await db.SaveChangesAsync(ct);
        return true;
    }
}
