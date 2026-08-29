using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IAudienceRepository
{
    /// <summary>All links with their products, ordered by card and display position.</summary>
    Task<List<AudienceProduct>> GetAllAsync(CancellationToken ct = default);

    /// <summary>Replaces the product list of one card with <paramref name="productIds"/>, in order.</summary>
    Task ReplaceAsync(string audienceKey, IReadOnlyList<int> productIds, CancellationToken ct = default);

    /// <summary>Ids that exist in the catalogue, out of the given set.</summary>
    Task<HashSet<int>> GetExistingProductIdsAsync(IReadOnlyList<int> productIds, CancellationToken ct = default);
}
