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

    public async Task<Result<ParsedBlogArticleDto>> ParseAsync(string url, CancellationToken ct = default)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            return Result<ParsedBlogArticleDto>.Failure("Укажите корректный URL");

        using var request = new HttpRequestMessage(HttpMethod.Get, uri);
        request.Headers.UserAgent.ParseAdd("Mozilla/5.0 EcoElementBot/1.0");

        using var response = await http.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode)
            return Result<ParsedBlogArticleDto>.Failure($"Не удалось загрузить страницу: HTTP {(int)response.StatusCode}");

        var html = await response.Content.ReadAsStringAsync(ct);
        var title = Clean(FirstMatch(html, OgTitleRegex(), TitleRegex(), H1Regex())) ?? uri.Host;
        var excerpt = Clean(FirstMatch(html, DescriptionRegex(), DescriptionContentFirstRegex(), ParagraphRegex()))
            ?? "Материал подготовлен для блога EcoElement.";
        var content = HtmlSanitizer.Sanitize(PageContentExtractor.Extract(html));
        var imageUrl = PageContentExtractor.ExtractImageUrl(html, uri);

        return Result<ParsedBlogArticleDto>.Success(new ParsedBlogArticleDto
        {
            Title = title,
            Slug = SlugHelper.ToSlug(title),
            Excerpt = excerpt.Length > 700 ? excerpt[..697] + "..." : excerpt,
            ContentHtml = content,
            CoverImageUrl = imageUrl,
            SourceUrl = uri.AbsoluteUri,
            SourceName = uri.Host.Replace("www.", "", StringComparison.OrdinalIgnoreCase),
            Category = BlogArticleCategory.UsefulMaterials,
            Tags = GuessTags(title, excerpt),
        });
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

    private static void AddIf(string text, List<string> tags, string needle, string tag)
    {
        if (text.Contains(needle, StringComparison.OrdinalIgnoreCase))
            tags.Add(tag);
    }
}
