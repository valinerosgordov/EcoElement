using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface ISiteTextRepository
{
    Task<List<SiteText>> GetAllAsync(CancellationToken ct = default);
    Task<SiteText?> GetByKeyAsync(string key, CancellationToken ct = default);
    Task<Dictionary<string, string>> GetMapAsync(CancellationToken ct = default);
    Task UpsertAsync(string key, string value, CancellationToken ct = default);
}
