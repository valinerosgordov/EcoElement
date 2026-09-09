using System.Text.RegularExpressions;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Enums;

namespace EcoElement.Infrastructure.Parsing;

public sealed partial class BlogArticleParser(HttpClient http)
{
    [GeneratedRegex(@"<title\b[^>]*>(.*?)</title>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex TitleRegex();

    [GeneratedRegex(@"<h1\b[^>]*>(.*?)</h1>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex H1Regex();

    [GeneratedRegex(@"<meta\s+[^>]*(?:name|property)\s*=\s*[""'](?:description|og:description)[""'][^>]*content\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex DescriptionRegex();

    [GeneratedRegex(@"<meta\s+[^>]*content\s*=\s*[""']([^""']+)[""'][^>]*(?:name|property)\s*=\s*[""'](?:description|og:description)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex DescriptionContentFirstRegex();

    [GeneratedRegex(@"<meta\s+[^>]*property\s*=\s*[""']og:title[""'][^>]*content\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex OgTitleRegex();

    [GeneratedRegex(@"<p\b[^>]*>(.*?)</p>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex ParagraphRegex();

    [GeneratedRegex(@"<[^>]+>")]
    private static partial Regex TagRegex();

    public Task<Result<ParsedBlogArticleDto>> ParseAsync(string url, CancellationToken ct = default) =>
        ParseAsync(new ParseBlogArticleRequestDto { Url = url }, ct);

    private static async Task<bool> ResolvesToPrivateAddressAsync(Uri uri, CancellationToken ct)
    {
        try
        {
            var addresses = await System.Net.Dns.GetHostAddressesAsync(uri.Host, ct);
            return addresses.Length == 0 || addresses.Any(IsPrivate);
        }
        catch
        {
            return true; // unresolvable host -> block
        }
    }

    private static bool IsPrivate(System.Net.IPAddress ip)
    {
        if (System.Net.IPAddress.IsLoopback(ip)) return true;
        if (ip.IsIPv4MappedToIPv6) return IsPrivate(ip.MapToIPv4());

        if (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
        {
            var b = ip.GetAddressBytes();
            return b[0] is 10 or 0 or 127
                || (b[0] == 172 && b[1] is >= 16 and <= 31)   // 172.16/12
                || (b[0] == 192 && b[1] == 168)                // 192.168/16
                || (b[0] == 169 && b[1] == 254)                // 169.254/16 link-local (cloud metadata)
                || (b[0] == 100 && b[1] is >= 64 and <= 127);  // 100.64/10 CGNAT
        }

        return ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal
            || (ip.GetAddressBytes()[0] & 0xFE) == 0xFC;       // fc00::/7 unique-local
    }

    public async Task<Result<ParsedBlogArticleDto>> ParseAsync(ParseBlogArticleRequestDto requestDto, CancellationToken ct = default)
    {
        var url = requestDto.Url;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            return Result<ParsedBlogArticleDto>.Failure("Укажите корректный URL");

        // SSRF guard: refuse to fetch hosts that resolve to private / loopback / link-local
        // addresses (cloud metadata, internal services, the OTLP collector, localhost).
        if (await ResolvesToPrivateAddressAsync(uri, ct))
            return Result<ParsedBlogArticleDto>.Failure("Импорт с этого адреса запрещён");

        using var request = new HttpRequestMessage(HttpMethod.Get, uri);
        request.Headers.UserAgent.ParseAdd("Mozilla/5.0 EcoElementBot/1.0");

        HttpResponseMessage response;
        try
        {
            response = await http.SendAsync(request, ct);
        }
        catch (HttpRequestException ex)
        {
            return Result<ParsedBlogArticleDto>.Failure($"Не удалось подключиться к источнику: {ex.Message}");
        }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested)
        {
            return Result<ParsedBlogArticleDto>.Failure("Источник слишком долго не отвечает");
        }

        using (response)
        {
            var html = await response.Content.ReadAsStringAsync(ct);
            if (!response.IsSuccessStatusCode && !CanParseHtmlFallback(response, html, uri))
                return Result<ParsedBlogArticleDto>.Failure($"Не удалось загрузить страницу: HTTP {(int)response.StatusCode}");

            var title = Clean(FirstMatch(html, OgTitleRegex(), TitleRegex(), H1Regex())) ?? uri.Host;
            var excerpt = Clean(FirstMatch(html, DescriptionRegex(), DescriptionContentFirstRegex(), ParagraphRegex()))
                ?? "Материал подготовлен для блога EcoElement.";
            var content = HtmlSanitizer.Sanitize(PageContentExtractor.Extract(html));
            var imageUrl = PageContentExtractor.ExtractImageUrl(html, uri);
            var videoUrl = PageContentExtractor.ExtractVideoUrl(html, uri) ?? (IsVideoPage(uri) ? uri.AbsoluteUri : null);
            var category = requestDto.Category ?? GuessCategory(uri);
            var subcategory = NormalizeOptional(requestDto.Subcategory) ?? GuessSubcategory(uri, videoUrl);
            var tags = MergeTags(GuessTags(title, excerpt), requestDto.Tags, subcategory, category);

            return Result<ParsedBlogArticleDto>.Success(new ParsedBlogArticleDto
            {
                Title = title,
                Slug = SlugHelper.ToSlug(title),
                Excerpt = excerpt.Length > 700 ? excerpt[..697] + "..." : excerpt,
                ContentHtml = content,
                CoverImageUrl = imageUrl,
                SourceUrl = uri.AbsoluteUri,
                SourceName = uri.Host.Replace("www.", "", StringComparison.OrdinalIgnoreCase),
                Category = category,
                Subcategory = subcategory,
                VideoUrl = videoUrl,
                Tags = tags,
            });
        }
    }

    private static string? FirstMatch(string html, params Regex[] patterns)
    {
        foreach (var pattern in patterns)
        {
            var match = pattern.Match(html);
            if (match.Success)
                return match.Groups[1].Value;
        }

        return null;
    }

    private static string? Clean(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return null;

        text = TagRegex().Replace(text, " ");
        text = System.Net.WebUtility.HtmlDecode(text);
        text = Regex.Replace(text, @"\s+", " ").Trim();
        return text.Length == 0 ? null : text;
    }

    private static List<string> GuessTags(string title, string excerpt)
    {
        var text = $"{title} {excerpt}".ToLowerInvariant();
        var tags = new List<string>();

        AddIf(text, tags, "хитозан", "Хитозан");
        AddIf(text, tags, "иммун", "Иммунитет");
        AddIf(text, tags, "кожа", "Кожа");
        AddIf(text, tags, "детокс", "Детоксикация");
        AddIf(text, tags, "витамин", "Витамины");
        AddIf(text, tags, "сустав", "Суставы");

        if (tags.Count == 0)
            tags.Add("Полезные материалы");

        return tags;
    }

    private static BlogArticleCategory GuessCategory(Uri uri)
    {
        var path = uri.AbsolutePath.ToLowerInvariant();
        if (path.Contains("/video/", StringComparison.Ordinal) || path.Contains("praktike-vracha", StringComparison.Ordinal))
            return BlogArticleCategory.Doctors;
        if (path.Contains("/opinions/", StringComparison.Ordinal))
            return BlogArticleCategory.Experts;

        return BlogArticleCategory.UsefulMaterials;
    }

    private static string? GuessSubcategory(Uri uri, string? videoUrl)
    {
        var path = uri.AbsolutePath.ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(videoUrl) || path.Contains("/video/", StringComparison.Ordinal))
            return "Видео";
        if (path.Contains("/opinions/", StringComparison.Ordinal))
            return "Мнения";
        if (path.Contains("/interview", StringComparison.Ordinal))
            return "Интервью";
        if (path.Contains("/klinich", StringComparison.Ordinal) || path.Contains("praktike-vracha", StringComparison.Ordinal))
            return "Клинические материалы";
        if (path.Contains("/novosti/", StringComparison.Ordinal))
            return "Новости";
        if (path.Contains("/stati", StringComparison.Ordinal))
            return "Статьи и публикации";

        return null;
    }

    private static List<string> MergeTags(
        IEnumerable<string> guessedTags,
        IEnumerable<string>? requestedTags,
        string? subcategory,
        BlogArticleCategory category)
    {
        var tags = new List<string>();
        AddRange(tags, requestedTags);
        AddRange(tags, guessedTags);

        if (!string.IsNullOrWhiteSpace(subcategory))
            AddRange(tags, [subcategory]);
        if (category == BlogArticleCategory.Doctors)
            AddRange(tags, ["Для врачей"]);

        return tags
            .Where(tag => !string.IsNullOrWhiteSpace(tag))
            .Select(tag => tag.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToList();
    }

    private static void AddRange(List<string> tags, IEnumerable<string>? values)
    {
        if (values is null)
            return;

        tags.AddRange(values);
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static bool IsVideoPage(Uri uri) =>
        uri.AbsolutePath.Contains("/video/", StringComparison.OrdinalIgnoreCase);

    private static bool CanParseHtmlFallback(HttpResponseMessage response, string html, Uri uri)
    {
        if ((int)response.StatusCode != 404)
            return false;
        if (!uri.Host.Contains("nfo.ru", StringComparison.OrdinalIgnoreCase))
            return false;
        if (html.Length < 2_000)
            return false;

        return H1Regex().IsMatch(html) || OgTitleRegex().IsMatch(html);
    }

    private static void AddIf(string text, List<string> tags, string needle, string tag)
    {
        if (text.Contains(needle, StringComparison.OrdinalIgnoreCase))
            tags.Add(tag);
    }
}