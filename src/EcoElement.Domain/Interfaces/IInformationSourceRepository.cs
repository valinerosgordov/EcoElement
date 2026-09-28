using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IInformationSourceRepository
{
    Task<List<InformationSource>> GetActiveAsync(CancellationToken ct = default);
    Task<List<InformationSource>> GetAllAsync(CancellationToken ct = default);
    Task<InformationSource?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<InformationSource> AddAsync(InformationSource source, CancellationToken ct = default);
    Task UpdateAsync(InformationSource source, CancellationToken ct = default);
    Task DeleteAsync(InformationSource source, CancellationToken ct = default);
}
