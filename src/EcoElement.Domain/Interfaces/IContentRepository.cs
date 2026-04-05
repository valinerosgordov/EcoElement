using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IContentRepository
{
    Task<IReadOnlyList<Certificate>> GetCertificatesAsync(CancellationToken ct = default);
    Task<IReadOnlyList<Promotion>> GetActivePromotionsAsync(CancellationToken ct = default);
}
