using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Api.Endpoints;

public static class CheckoutOptionsEndpoints
{
    public static void MapCheckoutOptionsEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/content/information-sources", async (InformationSourceService service, CancellationToken ct) =>
            Results.Ok(await service.GetActiveAsync(ct)))
            .WithTags("Content");

        var admin = app.MapGroup("/api/admin/checkout-options")
            .WithTags("AdminContent")
            .RequireAuthorization("Admin");

        admin.MapGet("/information-sources", async (InformationSourceService service, CancellationToken ct) =>
            Results.Ok(await service.GetAllAsync(ct)));

        admin.MapPost("/information-sources", async (CreateInformationSourceDto dto, InformationSourceService service, CancellationToken ct) =>
        {
            var result = await service.CreateAsync(dto, ct);
            return result.Match(
                value => Results.Created($"/api/admin/checkout-options/information-sources/{value.Id}", value),
                error => Results.BadRequest(new { error }));
        });

        admin.MapPut("/information-sources/{id:int}", async (int id, UpdateInformationSourceDto dto, InformationSourceService service, CancellationToken ct) =>
        {
            var result = await service.UpdateAsync(id, dto, ct);
            return result.Match(value => Results.Ok(value), error => Results.BadRequest(new { error }));
        });

        admin.MapDelete("/information-sources/{id:int}", async (int id, InformationSourceService service, CancellationToken ct) =>
        {
            var result = await service.DeleteAsync(id, ct);
            return result.Match(_ => Results.NoContent(), error => Results.NotFound(new { error }));
        });

        app.MapPost("/api/promocodes/validate", async (PromoCodeValidationRequestDto dto, PromoCodeService service, IProductRepository products, CancellationToken ct) =>
        {
            if (dto.Items is null || dto.Items.Count is 0 or > 50 || dto.Items.Any(item => item.Quantity <= 0))
                return Results.BadRequest(new { error = "Проверьте товары и количество в корзине" });

            var productMap = (await products.GetAllIncludingUnavailableAsync(ct)).ToDictionary(product => product.Id);
            decimal subtotal = 0;
            decimal eligibleSubtotal = 0;
            foreach (var item in dto.Items)
            {
                if (!productMap.TryGetValue(item.ProductId, out var product))
                    return Results.BadRequest(new { error = "Некоторые товары в корзине больше недоступны" });
                var lineTotal = (product.SellingPrice ?? 0m) * item.Quantity;
                subtotal += lineTotal;
                if (product.Category != ProductCategory.Promotions)
                    eligibleSubtotal += lineTotal;
            }

            var result = await service.ValidateAsync(dto.Code, subtotal, eligibleSubtotal, ct);
            return result.Match(
                quote => Results.Ok(new PromoCodeQuoteDto(
                    quote.PromoCode.Code,
                    quote.DiscountAmount,
                    subtotal,
                    subtotal - quote.DiscountAmount,
                    quote.PromoCode.AppliesToPromotionalProducts ? subtotal : eligibleSubtotal,
                    quote.PromoCode.AppliesToPromotionalProducts)),
                error => Results.BadRequest(new { error }));
        }).WithTags("Promocodes");

        var promoAdmin = app.MapGroup("/api/admin/promocodes")
            .WithTags("AdminPromocodes")
            .RequireAuthorization("Admin");

        promoAdmin.MapGet("/", async (PromoCodeService service, CancellationToken ct) => Results.Ok(await service.GetAllAsync(ct)));
        promoAdmin.MapPost("/", async (CreatePromoCodeDto dto, PromoCodeService service, CancellationToken ct) =>
        {
            var result = await service.CreateAsync(dto, ct);
            return result.Match(
                value => Results.Created($"/api/admin/promocodes/{value.Id}", value),
                error => Results.BadRequest(new { error }));
        });
        promoAdmin.MapPut("/{id:int}", async (int id, UpdatePromoCodeDto dto, PromoCodeService service, CancellationToken ct) =>
        {
            var result = await service.UpdateAsync(id, dto, ct);
            return result.Match(value => Results.Ok(value), error => Results.BadRequest(new { error }));
        });
        promoAdmin.MapDelete("/{id:int}", async (int id, PromoCodeService service, CancellationToken ct) =>
        {
            var result = await service.DeleteAsync(id, ct);
            return result.Match(_ => Results.NoContent(), error => Results.NotFound(new { error }));
        });
    }
}
