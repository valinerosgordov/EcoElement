using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;

namespace EcoElement.Domain.Interfaces;

public interface IProductRepository
{
    Task<IReadOnlyList<Product>> GetAllAsync(ProductCategory? category = null, CancellationToken ct = default);
    Task<IReadOnlyList<Product>> GetAllIncludingUnavailableAsync(CancellationToken ct = default);
    Task<Product?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task<Product?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Product> AddAsync(Product product, CancellationToken ct = default);
    Task UpdateAsync(Product product, CancellationToken ct = default);
    Task<ProductDeletionResult> DeleteAsync(int id, CancellationToken ct = default);
}
