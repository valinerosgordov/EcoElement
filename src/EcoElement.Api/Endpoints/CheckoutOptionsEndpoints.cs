using EcoElement.Application.DTOs;
using EcoElement.Application.Services;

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

        app.MapGet("/api/promocodes/validate", async (string? code, decimal subtotal, PromoCodeService service, CancellationToken ct) =>
        {
            var result = await service.ValidateAsync(code, subtotal, ct);
            return result.Match(
                quote => Results.Ok(new PromoCodeQuoteDto(quote.PromoCode.Code, quote.DiscountAmount, subtotal, subtotal - quote.DiscountAmount)),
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
