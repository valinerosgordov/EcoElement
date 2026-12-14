using System.Globalization;
using System.Text;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EcoElement.Api.Endpoints;

public static class AdminEndpoints
{
    private static readonly TimeZoneInfo AdminTimeZone = ResolveAdminTimeZone();

    /// <summary>Hard cap on the stored image itself.</summary>
    private const long MaxImageBytes = 8 * 1024 * 1024;

    /// <summary>
    /// Kestrel body cap for the upload endpoint. Deliberately a little above
    /// <see cref="MaxImageBytes"/> so a slightly oversized file still reaches the handler and
    /// gets a readable Russian 400 instead of an opaque 413; the multipart envelope (boundary,
    /// part headers) also lives inside this budget. Grossly oversized bodies are cut off by the server.
    /// </summary>
    private const long MaxUploadRequestBytes = MaxImageBytes + (256 * 1024);

    /// <summary>Web-root subfolder that already hosts the product photos shipped with the SPA.</summary>
    private const string UploadFolder = "products";

    private const int MaxSlugLength = 40;

    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin")
            .WithTags("Admin")
            .RequireAuthorization("Admin");

        // Dashboard
        group.MapGet("/dashboard", async (OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.GetDashboardAsync(ct);
            return result.Match(
                dashboard => Results.Ok(dashboard),
                error => Results.BadRequest(new { error }));
        });

        // Orders management
        group.MapGet("/orders", async (OrderStatus? status, DateOnly? from, DateOnly? to, OrderService orderService, CancellationToken ct) =>
        {
            if (from.HasValue && to.HasValue && from > to)
                return Results.BadRequest(new { error = "Начальная дата позже конечной" });
            var result = await orderService.GetAllAsync(status, ToUtcStart(from), ToUtcStart(to?.AddDays(1)), ct);
            return result.Match(
                orders => Results.Ok(orders),
                error => Results.BadRequest(new { error }));
        });

        group.MapGet("/orders/{id:int}", async (int id, OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.GetByIdAsync(id, ct);
            return result.Match(Results.Ok, error => Results.NotFound(new { error }));
        });

        group.MapGet("/orders/export", async (OrderStatus? status, DateOnly? from, DateOnly? to, OrderService orderService, CancellationToken ct) =>
        {
            if (from.HasValue && to.HasValue && from > to)
                return Results.BadRequest(new { error = "Начальная дата позже конечной" });
            var result = await orderService.GetAllAsync(status, ToUtcStart(from), ToUtcStart(to?.AddDays(1)), ct);
            if (!result.IsSuccess)
                return Results.BadRequest(new { error = result.Error });

            var csv = BuildOrdersCsv(result.Value!);
            var name = $"orders-{from?.ToString("yyyyMMdd", CultureInfo.InvariantCulture) ?? "all"}-{to?.ToString("yyyyMMdd", CultureInfo.InvariantCulture) ?? "all"}.csv";
            return Results.File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(csv)).ToArray(), "text/csv; charset=utf-8", name);
        });

        group.MapPut("/orders/{id:int}/status", async (int id, UpdateOrderStatusDto dto, OrderService orderService, CancellationToken ct) =>
        {
            var result = await orderService.UpdateStatusAsync(id, dto.Status, ct);
            return result.Match(
                order => Results.Ok(order),
                error => Results.NotFound(new { error }));
        });

        // Products management (CRUD) — unfiltered, admin sees all including unavailable
        group.MapPost("/products/reorder", async (ReorderProductsDto dto, IProductRepository repo, CancellationToken ct) =>
        {
            var order = 10;
            foreach (var id in dto.Ids.Distinct())
            {
                var product = await repo.GetByIdAsync(id, ct);
                if (product is null) continue;
                product.SortOrder = order;
                order += 10;
                await repo.UpdateAsync(product, ct);
            }
            return Results.NoContent();
        });

        group.MapGet("/products", async (IProductRepository repo, CancellationToken ct) =>
        {
            var products = await repo.GetAllIncludingUnavailableAsync(ct);
            return Results.Ok(products);
        });

        group.MapPost("/products", async (AdminCreateProductDto dto, IProductRepository repo, ProductService products, CancellationToken ct) =>
        {
            var slug = await products.ValidateSlugAsync(dto, ct: ct);
            if (!slug.IsSuccess) return Results.BadRequest(new { error = slug.Error });
            var product = new Product
            {
                Name = dto.Name,
                Slug = slug.Value!,
                ShortDescription = dto.ShortDescription,
                Description = dto.Description,
                Category = dto.Category,
                ActionTitle = ProductService.NormalizeSectionTitle(dto.ActionTitle),
                ActionDescription = dto.ActionDescription,
                IndicationsTitle = ProductService.NormalizeSectionTitle(dto.IndicationsTitle),
                Indications = dto.Indications,
                IngredientsTitle = ProductService.NormalizeSectionTitle(dto.IngredientsTitle),
                Ingredients = dto.Ingredients,
                UsageTitle = ProductService.NormalizeSectionTitle(dto.UsageTitle),
                UsageInstructions = dto.UsageInstructions,
                ImageUrls = dto.ImageUrls ?? [],
                Price = dto.Price,
                DiscountPrice = dto.DiscountPrice,
                PackagePrice = dto.PackagePrice,
                CertificateImageUrl = dto.CertificateImageUrl,
                IsAvailable = dto.IsAvailable,
                SortOrder = dto.SortOrder,
            };

            await repo.AddAsync(product, ct);
            return Results.Created($"/api/products/{product.Slug}", product);
        });

        group.MapPut("/products/{id:int}", async (int id, AdminCreateProductDto dto, IProductRepository repo, ProductService products, CancellationToken ct) =>
        {
            var product = await repo.GetByIdAsync(id, ct);
            if (product is null)
                return Results.NotFound(new { error = "Продукт не найден" });

            var slug = await products.ValidateSlugAsync(dto, id, ct);
            if (!slug.IsSuccess) return Results.BadRequest(new { error = slug.Error });

            product.Name = dto.Name;
            product.Slug = slug.Value!;
            product.ShortDescription = dto.ShortDescription;
            product.Description = dto.Description;
            product.Category = dto.Category;
            // Older admin clients omit headings; only an explicit string changes or resets one.
            if (dto.ActionTitle is not null)
                product.ActionTitle = ProductService.NormalizeSectionTitle(dto.ActionTitle);
            if (dto.IndicationsTitle is not null)
                product.IndicationsTitle = ProductService.NormalizeSectionTitle(dto.IndicationsTitle);
            if (dto.IngredientsTitle is not null)
                product.IngredientsTitle = ProductService.NormalizeSectionTitle(dto.IngredientsTitle);
            if (dto.UsageTitle is not null)
                product.UsageTitle = ProductService.NormalizeSectionTitle(dto.UsageTitle);
            product.ActionDescription = dto.ActionDescription;
            product.Indications = dto.Indications;
            product.Ingredients = dto.Ingredients;
            product.UsageInstructions = dto.UsageInstructions;
            product.ImageUrls = dto.ImageUrls ?? [];
            product.Price = dto.Price;
            product.DiscountPrice = dto.DiscountPrice;
            product.PackagePrice = dto.PackagePrice;
            product.CertificateImageUrl = dto.CertificateImageUrl;
            product.IsAvailable = dto.IsAvailable;
            product.SortOrder = dto.SortOrder;

            await repo.UpdateAsync(product, ct);
            return Results.Ok(product);
        });

        group.MapDelete("/products/{id:int}", async (int id, IProductRepository repo, CancellationToken ct) =>
        {
            var result = await repo.DeleteAsync(id, ct);
            if (result == ProductDeletionResult.NotFound)
                return Results.NotFound(new { error = "Продукт не найден" });

            if (result == ProductDeletionResult.HasOrders)
                return Results.Conflict(new { error = "Товар нельзя удалить: он есть в заказах. Чтобы убрать его из каталога, отключите доступность в настройках товара." });

            return Results.NoContent();
        });

        // Reviews management
        group.MapGet("/reviews", async (ReviewService reviewService, CancellationToken ct) =>
        {
            var result = await reviewService.GetAllAsync(ct);
            return result.Match(
                reviews => Results.Ok(reviews),
                error => Results.BadRequest(new { error }));
        });

        group.MapPut("/reviews/{id:int}/approve", async (int id, IReviewRepository repo, CancellationToken ct) =>
        {
            await repo.ApproveAsync(id, ct);
            return Results.Ok();
        });

        group.MapPut("/reviews/{id:int}/groups", async (int id, UpdateReviewGroupsDto dto, ReviewService service, CancellationToken ct) =>
        {
            var result = await service.UpdateGroupsAsync(id, dto, ct);
            return result.Match(_ => Results.Ok(), error => Results.BadRequest(new { error }));
        });

        group.MapDelete("/reviews/{id:int}", async (int id, IReviewRepository repo, CancellationToken ct) =>
        {
            await repo.DeleteAsync(id, ct);
            return Results.NoContent();
        });

        // Users management
        group.MapGet("/users", async (IUserRepository repo, CancellationToken ct) =>
        {
            var users = await repo.GetAllAsync(ct);
            return Results.Ok(users.Select(AuthService.MapToDto));
        });

        // "Подходит каждому" — which products each audience card links to.
        group.MapGet("/audience", async (AudienceService service, CancellationToken ct) =>
        {
            var result = await service.GetAllAsync(ct);
            return result.Match(Results.Ok, error => Results.Problem(error));
        });

        group.MapPut("/audience/{key}", async (
            string key, UpdateAudienceProductsDto dto, AudienceService service, CancellationToken ct) =>
        {
            var result = await service.UpdateAsync(key, dto, ct);
            return result.Match(Results.Ok, Results.BadRequest);
        });

        // Image upload — lets the admin panel pick a photo from disk instead of pasting a URL.
        group.MapPost("/upload", UploadImageAsync)
            // Auth here is a JWT bearer header, not a cookie, so there is no CSRF surface to
            // protect; without this the form-binding antiforgery metadata would demand a token.
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitAttribute(MaxUploadRequestBytes));
    }

    private static DateTime? ToUtcStart(DateOnly? date)
    {
        if (!date.HasValue)
            return null;

        var localStart = date.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(localStart, AdminTimeZone);
    }

    private static TimeZoneInfo ResolveAdminTimeZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Moscow");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Russian Standard Time");
        }
        catch (InvalidTimeZoneException)
        {
            return TimeZoneInfo.Utc;
        }
    }

    public static string BuildOrdersCsv(IReadOnlyList<AdminOrderDto> orders)
    {
        var builder = new StringBuilder();
        builder.AppendLine("Номер;Дата;Клиент;Email;Телефон;Адрес;Источник;Товары;Сумма;Упаковка;Доставка;Скидка;Бонусы;Промокод;Способ оплаты;Статус;Служба доставки;Способ доставки;Тариф;Пункт выдачи;Адрес доставки;Получатель;Статус отправления;Трек-номер");
        foreach (var order in orders)
        {
            var items = string.Join(", ", order.Items.Select(item => $"{item.ProductName} x{item.Quantity} ({item.UnitPrice:0.##} ₽)"));
            builder.AppendLine(string.Join(';',
                Csv(order.Id.ToString(CultureInfo.InvariantCulture)),
                Csv(TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(order.CreatedAt, DateTimeKind.Utc), AdminTimeZone).ToString("dd.MM.yyyy HH:mm", CultureInfo.InvariantCulture)),
                Csv(order.CustomerName), Csv(order.CustomerEmail), Csv(order.Phone), Csv(order.ShippingAddress),
                Csv(order.InformationSource), Csv(items),
                Csv(order.TotalAmount.ToString("0.##", CultureInfo.InvariantCulture)),
                Csv(order.PackagingCost.ToString("0.##", CultureInfo.InvariantCulture)),
                Csv(order.DeliveryCost.ToString("0.##", CultureInfo.InvariantCulture)),
                Csv(order.DiscountAmount.ToString("0.##", CultureInfo.InvariantCulture)),
                Csv(order.BonusUsed.ToString("0.##", CultureInfo.InvariantCulture)),
                Csv(order.PromoCode), Csv(order.PaymentMethod), Csv(order.Status),
                Csv(order.Delivery?.Provider),
                Csv(order.Delivery?.DeliveryMode switch { 3 => "Склад — дверь", 4 => "Склад — склад", 7 => "Склад — постамат", _ => null }),
                Csv(order.Delivery?.TariffCode.ToString(CultureInfo.InvariantCulture)),
                Csv(order.Delivery?.PointCode), Csv(order.Delivery?.Address), Csv(order.Delivery?.RecipientName),
                Csv(order.Delivery?.Status), Csv(order.Delivery?.TrackingNumber)));
        }
        return builder.ToString();
    }

    private static string Csv(string? value) => $"\"{(value ?? string.Empty).Replace("\"", "\"\"")}\"";

    /// <summary>
    /// Stores an uploaded product photo under <c>wwwroot/products</c> and returns its public URL.
    /// The stored name is always generated here — the client-supplied name is only a slug hint,
    /// never a path — so a crafted filename cannot escape the target folder.
    /// </summary>
    private static async Task<IResult> UploadImageAsync(
        IFormFile? file,
        IWebHostEnvironment env,
        CancellationToken ct)
    {
        if (file is null)
            return Results.BadRequest(new { error = "Файл не получен. Выберите изображение и повторите загрузку." });

        if (file.Length <= 0)
            return Results.BadRequest(new { error = "Файл пустой. Выберите другое изображение." });

        if (file.Length > MaxImageBytes)
        {
            var actualMb = file.Length / (1024d * 1024d);
            return Results.BadRequest(new { error = $"Файл слишком большой — {actualMb:0.#} МБ. Максимальный размер: 8 МБ." });
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!IsAllowedExtension(extension))
            return Results.BadRequest(new { error = "Неподдерживаемый формат файла. Загрузите изображение JPG, PNG или WEBP." });

        if (!IsAllowedContentType(file.ContentType))
            return Results.BadRequest(new { error = "Неподдерживаемый тип файла. Загрузите изображение JPG, PNG или WEBP." });

        // Extension and Content-Type both come from the client, so verify the actual bytes too:
        // a renamed non-image would otherwise land in the web root under an image name.
        if (!await HasMatchingImageSignatureAsync(file, extension, ct))
            return Results.BadRequest(new { error = "Файл не является изображением JPG, PNG или WEBP. Проверьте файл и попробуйте снова." });

        // WebRootPath is null until wwwroot exists (fresh checkout, before the SPA is built).
        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        var targetDirectory = Path.GetFullPath(Path.Combine(webRoot, UploadFolder));
        Directory.CreateDirectory(targetDirectory);

        var fileName = $"{BuildSlug(Path.GetFileNameWithoutExtension(file.FileName))}-{Guid.NewGuid().ToString("N")[..8]}{extension}";
        var fullPath = Path.GetFullPath(Path.Combine(targetDirectory, fileName));

        // Defence in depth: the name is generated above, but assert it still resolves inside the folder.
        if (!fullPath.StartsWith(targetDirectory + Path.DirectorySeparatorChar, StringComparison.Ordinal))
            return Results.BadRequest(new { error = "Недопустимое имя файла." });

        try
        {
            await using var target = new FileStream(
                fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, bufferSize: 81920, useAsync: true);
            await file.CopyToAsync(target, ct);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            TryDeletePartialFile(fullPath);
            return Results.BadRequest(new { error = "Не удалось сохранить файл на сервере. Попробуйте ещё раз." });
        }
        catch (OperationCanceledException)
        {
            TryDeletePartialFile(fullPath);
            throw;
        }

        return Results.Ok(new { url = $"/{UploadFolder}/{fileName}" });
    }

    private static bool IsAllowedExtension(string extension) =>
        extension is ".jpg" or ".jpeg" or ".png" or ".webp";

    private static bool IsAllowedContentType(string? contentType) =>
        contentType is not null
        && (contentType.Equals("image/jpeg", StringComparison.OrdinalIgnoreCase)
            || contentType.Equals("image/jpg", StringComparison.OrdinalIgnoreCase)
            || contentType.Equals("image/pjpeg", StringComparison.OrdinalIgnoreCase)
            || contentType.Equals("image/png", StringComparison.OrdinalIgnoreCase)
            || contentType.Equals("image/webp", StringComparison.OrdinalIgnoreCase));

    private static async Task<bool> HasMatchingImageSignatureAsync(IFormFile file, string extension, CancellationToken ct)
    {
        var header = new byte[12];
        int read;

        // Own read stream — CopyToAsync opens its own afterwards, so no rewind is needed.
        await using (var source = file.OpenReadStream())
            read = await source.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);

        return MatchesSignature(header.AsSpan(0, read), extension);
    }

    /// <summary>The 8 bytes every PNG file starts with. Compiles to a data-section blob, not an array.</summary>
    private static ReadOnlySpan<byte> PngSignature => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private static bool MatchesSignature(ReadOnlySpan<byte> header, string extension) => extension switch
    {
        ".jpg" or ".jpeg" => header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
        ".png" => header.Length >= 8 && header[..8].SequenceEqual(PngSignature),
        ".webp" => header.Length >= 12 && header[..4].SequenceEqual("RIFF"u8) && header[8..12].SequenceEqual("WEBP"u8),
        _ => false,
    };

    /// <summary>
    /// Reduces an arbitrary upload name to lowercase latin letters, digits and single dashes.
    /// Non-latin names (Cyrillic photo names are the norm here) simply collapse to "image" —
    /// uniqueness comes from the suffix appended by the caller, not from this slug.
    /// </summary>
    private static string BuildSlug(string rawName)
    {
        Span<char> buffer = stackalloc char[MaxSlugLength];
        var length = 0;
        var lastWasDash = false;

        foreach (var ch in rawName)
        {
            if (length == MaxSlugLength)
                break;

            var normalized = char.ToLowerInvariant(ch);
            if (normalized is (>= 'a' and <= 'z') or (>= '0' and <= '9'))
            {
                buffer[length++] = normalized;
                lastWasDash = false;
            }
            else if (length > 0 && !lastWasDash)
            {
                buffer[length++] = '-';
                lastWasDash = true;
            }
        }

        while (length > 0 && buffer[length - 1] == '-')
            length--;

        return length == 0 ? "image" : new string(buffer[..length]);
    }

    private static void TryDeletePartialFile(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            // Best-effort cleanup — the original failure is what gets reported.
        }
    }
}
