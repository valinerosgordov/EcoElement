using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IReviewRepository
{
    Task<IReadOnlyList<Review>> GetApprovedAsync(int? productId = null, CancellationToken ct = default);
    Task<IReadOnlyList<Review>> GetAllAsync(CancellationToken ct = default);
    Task<Review> AddAsync(Review review, CancellationToken ct = default);
    Task ApproveAsync(int id, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
    Task<bool> UpdateGroupsAsync(int id, List<string> keys, CancellationToken ct = default);
}
