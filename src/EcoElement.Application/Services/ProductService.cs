using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class ProductService(IProductRepository repository)
{
    public async Task<Result<string>> ValidateSlugAsync(AdminCreateProductDto dto, int? productId = null, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return Result<string>.Failure("Укажите название товара");
        if (dto.Price < 0)
            return Result<string>.Failure("Цена не может быть отрицательной");
        if (dto.ActionTitle?.Trim().Length > 120 || dto.IndicationsTitle?.Trim().Length > 120
            || dto.IngredientsTitle?.Trim().Length > 120 || dto.UsageTitle?.Trim().Length > 120)
            return Result<string>.Failure("Заголовок раздела товара должен содержать не более 120 символов");
        var slug = SlugHelper.ToSlug(string.IsNullOrWhiteSpace(dto.Slug) ? dto.Name : dto.Slug);
        var existing = await repository.GetBySlugAsync(slug, ct).ConfigureAwait(false);
        return existing is not null && existing.Id != productId
            ? Result<string>.Failure("Такой адрес товара уже используется. Укажите другой адрес.")
            : Result<string>.Success(slug);
    }

    public static string? NormalizeSectionTitle(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public async Task<Result<IReadOnlyList<ProductListDto>>> GetAllAsync(
        ProductCategory? category = null, CancellationToken ct = default)
    {
        var products = await repository.GetAllAsync(category, ct);

        var dtos = products.Select(p => new ProductListDto(
            p.Id, p.Name, p.Slug, p.ShortDescription,
            p.Category, p.ImageUrls, p.Price, p.IsAvailable, p.DiscountPrice, p.PackagePrice
        )).ToList();

        return Result<IReadOnlyList<ProductListDto>>.Success(dtos);
    }

    public async Task<Result<ProductDto>> GetBySlugAsync(string slug, CancellationToken ct = default)
    {
        var product = await repository.GetBySlugAsync(slug, ct);

        if (product is null)
            return Result<ProductDto>.Failure("Product not found");

        var dto = new ProductDto(
            product.Id, product.Name, product.Slug, product.ShortDescription,
            product.Description, product.Category, product.ActionDescription,
            product.Indications, product.Ingredients, product.UsageInstructions,
            product.ImageUrls, product.Price, product.IsAvailable,
            product.DiscountPrice, product.PackagePrice, product.CertificateImageUrl,
            product.ActionTitle, product.IndicationsTitle, product.IngredientsTitle, product.UsageTitle
        );

        return Result<ProductDto>.Success(dto);
    }
}
