using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class ContentService(IContentRepository repository)
{
    public async Task<Result<IReadOnlyList<CertificateDto>>> GetCertificatesAsync(CancellationToken ct = default)
    {
        var certs = await repository.GetCertificatesAsync(ct);
        var dtos = certs.Select(c => new CertificateDto(c.Id, c.Title, c.ImageUrl)).ToList();
        return Result<IReadOnlyList<CertificateDto>>.Success(dtos);
    }

    public async Task<Result<IReadOnlyList<PromotionDto>>> GetActivePromotionsAsync(CancellationToken ct = default)
    {
        var promos = await repository.GetActivePromotionsAsync(ct);
        var dtos = promos.Select(p => new PromotionDto(p.Id, p.Title, p.Description, p.ImageUrl)).ToList();
        return Result<IReadOnlyList<PromotionDto>>.Success(dtos);
    }
}
