using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Infrastructure.Repositories;

public sealed class ProductRepository(AppDbContext db) : IProductRepository
{
    public async Task<IReadOnlyList<Product>> GetAllAsync(
        ProductCategory? category = null, CancellationToken ct = default)
    {
        var query = db.Products.AsNoTracking().Where(p => p.IsAvailable);

        if (category.HasValue)
            query = query.Where(p => p.Category == category.Value);

        return await query.OrderBy(p => p.SortOrder).ThenBy(p => p.Name).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Product>> GetAllIncludingUnavailableAsync(CancellationToken ct = default)
    {
        return await db.Products.AsNoTracking().OrderBy(p => p.SortOrder).ThenBy(p => p.Name).ToListAsync(ct);
    }

    public async Task<Product?> GetBySlugAsync(string slug, CancellationToken ct = default)
    {
        return await db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == slug, ct);
    }

    public async Task<Product?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        return await db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);
    }

    public async Task<Product> AddAsync(Product product, CancellationToken ct = default)
    {
        db.Products.Add(product);
        await db.SaveChangesAsync(ct);
        return product;
    }

    public Task UpdateAsync(Product product, CancellationToken ct = default)
    {
        db.Products.Update(product);
        return db.SaveChangesAsync(ct);
    }

    public async Task<ProductDeletionResult> DeleteAsync(int id, CancellationToken ct = default)
    {
        // Keep the order check and deletion in one statement so a concurrent checkout
        // cannot insert an order item between a separate check and the delete.
        var deleted = await db.Products
            .Where(product => product.Id == id
                && !db.OrderItems.Any(item => item.ProductId == product.Id))
            .ExecuteDeleteAsync(ct)
            .ConfigureAwait(false);

        if (deleted > 0)
            return ProductDeletionResult.Deleted;

        return await db.Products.AnyAsync(product => product.Id == id, ct).ConfigureAwait(false)
            ? ProductDeletionResult.HasOrders
            : ProductDeletionResult.NotFound;
    }
}
