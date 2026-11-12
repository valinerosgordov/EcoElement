using System.IO.Compression;
using Microsoft.AspNetCore.Mvc;

namespace EcoElement.Api.Endpoints;

public static class DocumentEndpoints
{
    private const long MaxBytes = 20 * 1024 * 1024;

    public static void MapDocumentEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/admin/documents", UploadAsync)
            .RequireAuthorization("Admin")
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitAttribute(MaxBytes + 256 * 1024),
                new RequestFormLimitsAttribute { MultipartBodyLengthLimit = MaxBytes + 256 * 1024 });
        app.MapPost("/api/admin/videos", UploadVideoAsync)
            .RequireAuthorization("Admin")
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitAttribute(MaxBytes + 256 * 1024),
                new RequestFormLimitsAttribute { MultipartBodyLengthLimit = MaxBytes + 256 * 1024 });
    }

    private static async Task<IResult> UploadAsync(IFormFile? file, IConfiguration config, IWebHostEnvironment env, CancellationToken ct)
    {
        if (file is null || file.Length == 0 || file.Length > MaxBytes)
            return Results.BadRequest(new { error = "Выберите PDF, PPT или PPTX размером до 20 МБ." });
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension is not (".pdf" or ".ppt" or ".pptx"))
            return Results.BadRequest(new { error = "Поддерживаются документы PDF, PPT и PPTX." });
        await using var input = file.OpenReadStream();
        if (!await HasDocumentSignatureAsync(input, extension, ct))
            return Results.BadRequest(new { error = "Содержимое файла не соответствует формату PDF, PPT или PPTX." });
        input.Position = 0;
        var mediaPath = config["Media:Path"];
        var folder = string.IsNullOrWhiteSpace(mediaPath)
            ? Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "documents")
            : Path.Combine(Path.GetFullPath(mediaPath, env.ContentRootPath), "research");
        Directory.CreateDirectory(folder);
        var name = $"{Guid.NewGuid():N}{extension}";
        var destination = Path.Combine(folder, name);
        try
        {
            await using var output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, true);
            await input.CopyToAsync(output, ct);
        }
        catch
        {
            File.Delete(destination);
            throw;
        }
        return Results.Ok(new { url = string.IsNullOrWhiteSpace(mediaPath) ? $"/documents/{name}" : $"/media/research/{name}" });
    }

    private static async Task<IResult> UploadVideoAsync(IFormFile? file, IConfiguration config, IWebHostEnvironment env, CancellationToken ct)
    {
        if (file is null || file.Length == 0 || file.Length > MaxBytes)
            return Results.BadRequest(new { error = "Выберите видео MP4 или WEBM размером до 20 МБ." });
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension is not (".mp4" or ".webm"))
            return Results.BadRequest(new { error = "Поддерживаются видео MP4 и WEBM." });
        await using var input = file.OpenReadStream();
        var header = new byte[12];
        var read = await input.ReadAtLeastAsync(header, 12, throwOnEndOfStream: false, ct);
        var mp4 = extension == ".mp4" && read >= 8 && header.AsSpan(4, 4).SequenceEqual("ftyp"u8);
        var webm = extension == ".webm" && read >= 4 && header[0] == 0x1A && header[1] == 0x45 && header[2] == 0xDF && header[3] == 0xA3;
        if (!mp4 && !webm)
            return Results.BadRequest(new { error = "Содержимое файла не соответствует формату MP4 или WEBM." });
        input.Position = 0;
        var mediaPath = config["Media:Path"];
        var folder = string.IsNullOrWhiteSpace(mediaPath)
            ? Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "media", "doctors")
            : Path.Combine(Path.GetFullPath(mediaPath, env.ContentRootPath), "doctors");
        Directory.CreateDirectory(folder);
        var name = $"{Guid.NewGuid():N}{extension}";
        var destination = Path.Combine(folder, name);
        try
        {
            await using var output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, true);
            await input.CopyToAsync(output, ct);
        }
        catch
        {
            File.Delete(destination);
            throw;
        }
        return Results.Ok(new { url = $"/media/doctors/{name}" });
    }

    public static async Task<bool> HasDocumentSignatureAsync(Stream stream, string extension, CancellationToken ct = default)
    {
        var header = new byte[8];
        var read = await stream.ReadAtLeastAsync(header, 8, throwOnEndOfStream: false, ct);
        if (read < 8) return false;
        if (extension == ".pdf") return header.AsSpan(0, 5).SequenceEqual("%PDF-"u8);
        if (extension == ".ppt") return header.AsSpan().SequenceEqual(new byte[] { 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1 });
        if (extension != ".pptx" || header[0] != 'P' || header[1] != 'K') return false;
        stream.Position = 0;
        try
        {
            using var archive = new ZipArchive(stream, ZipArchiveMode.Read, leaveOpen: true);
            return archive.GetEntry("[Content_Types].xml") != null && archive.GetEntry("ppt/presentation.xml") != null;
        }
        catch (InvalidDataException) { return false; }
    }
}
