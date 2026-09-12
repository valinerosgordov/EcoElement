using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class ReviewService(IReviewRepository repository, IProductRepository products)
{
    public async Task<Result<IReadOnlyList<ReviewDto>>> GetAllAsync(CancellationToken ct = default)
    {
        var reviews = await repository.GetAllAsync(ct);

        var dtos = reviews.Select(r => new ReviewDto(
            r.Id, r.AuthorName, r.Text, r.Rating, r.ProductId, r.IsApproved, r.CreatedAt, r.VideoUrl, r.ImageUrls, r.ProductGroupKeys
        )).ToList();

        return Result<IReadOnlyList<ReviewDto>>.Success(dtos);
    }

    public async Task<Result<IReadOnlyList<ReviewDto>>> GetApprovedAsync(
        int? productId = null, CancellationToken ct = default)
    {
        var reviews = await repository.GetApprovedAsync(productId, ct);

        var dtos = reviews.Select(r => new ReviewDto(
            r.Id, r.AuthorName, r.Text, r.Rating, r.ProductId, r.IsApproved, r.CreatedAt, r.VideoUrl, r.ImageUrls, r.ProductGroupKeys
        )).ToList();

        return Result<IReadOnlyList<ReviewDto>>.Success(dtos);
    }

    public async Task<Result<ReviewDto>> CreateAsync(CreateReviewDto dto, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.AuthorName))
            return Result<ReviewDto>.Failure("Укажите имя");
        if (string.IsNullOrWhiteSpace(dto.Text))
            return Result<ReviewDto>.Failure("Отзыв не может быть пустым");

        var groupKey = dto.ProductGroupKey;
        if (groupKey is not null && !ReviewProductGroups.All.Any(g => g.Key == groupKey))
            return Result<ReviewDto>.Failure("Выберите продукт из списка");
        if (dto.ProductId is int productId)
        {
            var product = await products.GetByIdAsync(productId, ct);
            if (product is null) return Result<ReviewDto>.Failure("Продукт не найден");
            groupKey = ReviewProductGroups.ForProduct(product.Slug);
        }

        var review = new Review
        {
            AuthorName = dto.AuthorName.Trim(),
            Text = dto.Text.Trim(),
            Rating = Math.Clamp(dto.Rating, 1, 5),
            ProductId = dto.ProductId,
            ProductGroupKeys = groupKey is null ? [] : [groupKey],
            IsApproved = false,
            CreatedAt = DateTime.UtcNow
        };

        var created = await repository.AddAsync(review, ct);

        return Result<ReviewDto>.Success(new ReviewDto(
            created.Id, created.AuthorName, created.Text,
            created.Rating, created.ProductId, created.IsApproved, created.CreatedAt,
            ProductGroupKeys: created.ProductGroupKeys
        ));
    }

    public async Task<Result<bool>> UpdateGroupsAsync(int id, UpdateReviewGroupsDto dto, CancellationToken ct = default)
    {
        if (dto.ProductGroupKeys is null || dto.ProductGroupKeys.Any(k => !ReviewProductGroups.All.Any(g => g.Key == k)))
            return Result<bool>.Failure("Выберите продукты из списка");
        var updated = await repository.UpdateGroupsAsync(id, dto.ProductGroupKeys.Distinct().ToList(), ct);
        return updated ? Result<bool>.Success(true) : Result<bool>.Failure("Отзыв не найден");
    }
}
