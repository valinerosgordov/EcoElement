using EcoElement.Application.DTOs;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class SiteTextService(ISiteTextRepository repository)
{
    public async Task<List<SiteTextDto>> GetAllAsync(CancellationToken ct = default)
    {
        var texts = await repository.GetAllAsync(ct);
        return texts.Select(t => new SiteTextDto
        {
            Key = t.Key,
            Value = t.Value,
            Description = t.Description,
        }).ToList();
    }

    public Task<Dictionary<string, string>> GetMapAsync(CancellationToken ct = default) =>
        repository.GetMapAsync(ct);

    public Task UpdateAsync(string key, string value, CancellationToken ct = default) =>
        repository.UpsertAsync(key, value, ct);
}
