using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed record PromoCodeValidation(PromoCode PromoCode, decimal DiscountAmount);

public sealed class PromoCodeService(IPromoCodeRepository repository)
{
    public async Task<IReadOnlyList<PromoCodeDto>> GetAllAsync(CancellationToken ct = default) =>
        (await repository.GetAllAsync(ct)).Select(Map).ToList();

    public async Task<Result<PromoCodeValidation>> ValidateAsync(string? rawCode, decimal subtotal, decimal eligibleSubtotal, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawCode))
            return Result<PromoCodeValidation>.Failure("Введите промокод");

        var code = NormalizeCode(rawCode);
        var promo = await repository.GetByCodeAsync(code, ct);
        if (promo is null || !promo.IsActive)
            return Result<PromoCodeValidation>.Failure("Промокод не найден или отключён");

        var now = DateTime.UtcNow;
        if (promo.StartsAt.HasValue && promo.StartsAt.Value > now || promo.EndsAt.HasValue && promo.EndsAt.Value < now)
            return Result<PromoCodeValidation>.Failure("Срок действия промокода закончился или ещё не начался");
        if (promo.UsageLimit.HasValue && promo.UsedCount >= promo.UsageLimit.Value)
            return Result<PromoCodeValidation>.Failure("Лимит использований промокода исчерпан");
        var discountBase = promo.AppliesToPromotionalProducts ? subtotal : eligibleSubtotal;
        if (discountBase <= 0)
            return Result<PromoCodeValidation>.Failure("Промокод не распространяется на акционные товары");
        if (discountBase < promo.MinimumOrderAmount)
            return Result<PromoCodeValidation>.Failure($"Минимальная сумма заказа для промокода — {promo.MinimumOrderAmount:0.##} ₽");

        var discount = promo.DiscountPercent.HasValue
            ? discountBase * promo.DiscountPercent.Value / 100m
            : promo.DiscountAmount ?? 0m;
        discount = Math.Round(Math.Clamp(discount, 0, discountBase), 2, MidpointRounding.AwayFromZero);
        return Result<PromoCodeValidation>.Success(new PromoCodeValidation(promo, discount));
    }

    public Task<Result<PromoCodeValidation>> ValidateAsync(string? rawCode, decimal subtotal, CancellationToken ct = default) =>
        ValidateAsync(rawCode, subtotal, subtotal, ct);

    public async Task<Result<PromoCodeDto>> CreateAsync(CreatePromoCodeDto dto, CancellationToken ct = default)
    {
        var validation = ValidateInput(dto.Code, dto.DiscountPercent, dto.DiscountAmount, dto.MinimumOrderAmount, dto.StartsAt, dto.EndsAt, dto.UsageLimit);
        if (validation is not null)
            return Result<PromoCodeDto>.Failure(validation);

        var promo = await repository.AddAsync(new PromoCode
        {
            Code = NormalizeCode(dto.Code), Description = dto.Description?.Trim(),
            DiscountPercent = dto.DiscountPercent, DiscountAmount = dto.DiscountAmount,
            MinimumOrderAmount = Math.Max(0, dto.MinimumOrderAmount), StartsAt = dto.StartsAt, EndsAt = dto.EndsAt,
            IsActive = dto.IsActive, AppliesToPromotionalProducts = dto.AppliesToPromotionalProducts, UsageLimit = dto.UsageLimit,
        }, ct);
        return Result<PromoCodeDto>.Success(Map(promo));
    }

    public async Task<Result<PromoCodeDto>> UpdateAsync(int id, UpdatePromoCodeDto dto, CancellationToken ct = default)
    {
        var promo = await repository.GetByIdAsync(id, ct);
        if (promo is null)
            return Result<PromoCodeDto>.Failure("Промокод не найден");

        var validation = ValidateInput(dto.Code, dto.DiscountPercent, dto.DiscountAmount, dto.MinimumOrderAmount, dto.StartsAt, dto.EndsAt, dto.UsageLimit);
        if (validation is not null)
            return Result<PromoCodeDto>.Failure(validation);

        promo.Code = NormalizeCode(dto.Code); promo.Description = dto.Description?.Trim();
        promo.DiscountPercent = dto.DiscountPercent; promo.DiscountAmount = dto.DiscountAmount;
        promo.MinimumOrderAmount = Math.Max(0, dto.MinimumOrderAmount); promo.StartsAt = dto.StartsAt; promo.EndsAt = dto.EndsAt;
        promo.IsActive = dto.IsActive; promo.AppliesToPromotionalProducts = dto.AppliesToPromotionalProducts; promo.UsageLimit = dto.UsageLimit;
        await repository.UpdateAsync(promo, ct);
        return Result<PromoCodeDto>.Success(Map(promo));
    }

    public async Task<Result<bool>> DeleteAsync(int id, CancellationToken ct = default)
    {
        var promo = await repository.GetByIdAsync(id, ct);
        if (promo is null)
            return Result<bool>.Failure("Промокод не найден");
        await repository.DeleteAsync(promo, ct);
        return Result<bool>.Success(true);
    }

    public Task<bool> TryReserveUsageAsync(PromoCode promo, CancellationToken ct = default) =>
        repository.TryReserveUsageAsync(promo, DateTime.UtcNow, ct);

    private static string NormalizeCode(string code) => code.Trim().ToUpperInvariant();

    private static string? ValidateInput(string code, decimal? percent, decimal? amount, decimal minimum, DateTime? starts, DateTime? ends, int? usageLimit)
    {
        var normalized = NormalizeCode(code);
        if (normalized.Length is < 2 or > 64 || normalized.Any(c => !(char.IsLetterOrDigit(c) || c is '_' or '-')))
            return "Код промокода должен содержать 2–64 латинских букв, цифр, дефисов или подчёркиваний";
        if (percent.HasValue == amount.HasValue)
            return "Укажите либо скидку в процентах, либо фиксированную сумму";
        if (percent is < 0 or > 100 || amount is < 0 || minimum < 0 || usageLimit is < 1)
            return "Параметры скидки имеют недопустимое значение";
        if (starts.HasValue && ends.HasValue && starts > ends)
            return "Дата окончания должна быть позже даты начала";
        return null;
    }

    private static PromoCodeDto Map(PromoCode promo) => new(
        promo.Id, promo.Code, promo.Description, promo.DiscountPercent, promo.DiscountAmount,
        promo.MinimumOrderAmount, promo.StartsAt, promo.EndsAt, promo.IsActive, promo.AppliesToPromotionalProducts, promo.UsageLimit, promo.UsedCount);
}
