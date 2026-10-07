using EcoElement.Infrastructure.Email;

namespace EcoElement.Api.Endpoints;

public static class EmailSettingsEndpoints
{
    public static void MapEmailSettingsEndpoints(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/admin/email-settings").WithTags("Admin").RequireAuthorization("Admin");
        admin.MapGet("", async (EmailSettingsService service, CancellationToken ct) => Results.Ok(await service.GetAsync(ct)));
        admin.MapPut("", async (UpdateEmailSettingsDto dto, EmailSettingsService service, CancellationToken ct) =>
        {
            var result = await service.UpdateAsync(dto, ct);
            return result.Match(value => Results.Ok(value), error => Results.BadRequest(new { error }));
        });
        admin.MapGet("/deliveries", async (EmailSettingsService service, CancellationToken ct) => Results.Ok(await service.GetDeliveriesAsync(ct)));
    }
}
