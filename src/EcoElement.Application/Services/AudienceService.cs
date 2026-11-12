using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

/// <summary>
/// Products attached to the six "Подходит каждому" cards on the home page.
/// The cards are fixed; only their product lists are editable content.
/// </summary>
public sealed class AudienceService(IAudienceRepository repository)
{
    private const int MaxProductsPerCard = 4;

    /// <summary>All six cards, in layout order; a card with nothing attached comes back empty.</summary>
    public async Task<Result<IReadOnlyList<AudienceCardDto>>> GetAllAsync(CancellationToken ct = default)
    {
        var links = await repository.GetAllAsync(ct);

        var byKey = links
            .Where(l => l.Product is not null)
            .GroupBy(l => l.AudienceKey, StringComparer.Ordinal)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlyList<ProductListDto>)[.. g
                    .OrderBy(l => l.SortOrder)
                    .Select(l => new ProductListDto(
                        l.Product!.Id, l.Product.Name, l.Product.Slug, l.Product.ShortDescription,
                        l.Product.Category, l.Product.ImageUrls, l.Product.Price, l.Product.IsAvailable, l.Product.DiscountPrice, l.Product.PackagePrice))],
                StringComparer.Ordinal);

        var cards = AudienceKeys.All
            .Select(key => new AudienceCardDto(
                key,
                byKey.TryGetValue(key, out var products) ? products : []))
            .ToList();

        return Result<IReadOnlyList<AudienceCardDto>>.Success(cards);
    }

    public async Task<Result<AudienceCardDto>> UpdateAsync(
        string audienceKey, UpdateAudienceProductsDto dto, CancellationToken ct = default)
    {
        if (!AudienceKeys.IsKnown(audienceKey))
            return Result<AudienceCardDto>.Failure("Неизвестная аудитория");

        // De-duplicate while keeping the admin's order; the unique index would
        // otherwise reject the whole save on a double-click in the picker.
        var ids = dto.ProductIds.Distinct().ToList();

        if (ids.Count > MaxProductsPerCard)
            return Result<AudienceCardDto>.Failure($"Не больше {MaxProductsPerCard} товаров на карточку");

        if (ids.Count > 0)
        {
            var existing = await repository.GetExistingProductIdsAsync(ids, ct);
            var missing = ids.Where(id => !existing.Contains(id)).ToList();
            if (missing.Count > 0)
                return Result<AudienceCardDto>.Failure($"Товары не найдены: {string.Join(", ", missing)}");
        }

        await repository.ReplaceAsync(audienceKey, ids, ct);

        var all = await GetAllAsync(ct);
        var card = all.Value?.FirstOrDefault(c => c.AudienceKey == audienceKey);
        return card is null
            ? Result<AudienceCardDto>.Failure("Не удалось прочитать карточку после сохранения")
            : Result<AudienceCardDto>.Success(card);
    }
}
