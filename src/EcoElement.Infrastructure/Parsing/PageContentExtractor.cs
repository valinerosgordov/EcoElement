using System.Text.RegularExpressions;

namespace EcoElement.Infrastructure.Parsing;

public static partial class PageContentExtractor
{
    private const int MaxInputLength = 200_000;
    private const int MaxOutputLength = 20_000;

    [GeneratedRegex(@"<!--.*?-->", RegexOptions.Singleline)]
    private static partial Regex CommentRegex();

    [GeneratedRegex(@"<script\b[^<]*(?:(?!</script>)<[^<]*)*</script>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex ScriptRegex();

    [GeneratedRegex(@"<style\b[^<]*(?:(?!</style>)<[^<]*)*</style>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex StyleRegex();

    [GeneratedRegex(@"<(nav|footer|header|aside|form|iframe|noscript|svg|button)\b[^>]*>.*?</\1>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex NoiseBlockRegex();

    [GeneratedRegex(@"<body\b[^>]*>(.*?)</body>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex BodyRegex();

    [GeneratedRegex(@"<(article|main|section|div)\b[^>]*>", RegexOptions.IgnoreCase)]
    private static partial Regex OpenTagRegex();

    [GeneratedRegex(@"</?(article|main|section|div)\b", RegexOptions.IgnoreCase)]
    private static partial Regex TagRegex();

    [GeneratedRegex(@"<p\b", RegexOptions.IgnoreCase)]
    private static partial Regex ParagraphRegex();

    [GeneratedRegex(@"\s{2,}")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"<meta\s+[^>]*property\s*=\s*[""']og:image[""'][^>]*content\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex OgImagePropFirstRegex();

    [GeneratedRegex(@"<meta\s+[^>]*content\s*=\s*[""']([^""']+)[""'][^>]*property\s*=\s*[""']og:image[""']", RegexOptions.IgnoreCase)]
    private static partial Regex OgImageContentFirstRegex();

    [GeneratedRegex(@"<meta\s+[^>]*name\s*=\s*[""']twitter:image[""'][^>]*content\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex TwitterImageRegex();

    [GeneratedRegex(@"<img\s+[^>]*src\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex FirstImgRegex();

    [GeneratedRegex(@"<meta\s+[^>]*property\s*=\s*[""']og:video(?::url)?[""'][^>]*content\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex OgVideoPropFirstRegex();

    [GeneratedRegex(@"<meta\s+[^>]*content\s*=\s*[""']([^""']+)[""'][^>]*property\s*=\s*[""']og:video(?::url)?[""']", RegexOptions.IgnoreCase)]
    private static partial Regex OgVideoContentFirstRegex();

    [GeneratedRegex(@"<iframe\s+[^>]*src\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase)]
    private static partial Regex IframeSrcRegex();

    public static string? Extract(string html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return null;

        if (html.Length > MaxInputLength)
            html = html[..MaxInputLength];

        html = CommentRegex().Replace(html, "");
        html = ScriptRegex().Replace(html, "");
        html = StyleRegex().Replace(html, "");
        html = NoiseBlockRegex().Replace(html, "");

        var body = TryExtract(BodyRegex(), html) ?? html;
        var content = FindBestBlock(body) ?? body;
        content = WhitespaceRegex().Replace(content, " ").Trim();

        if (content.Length < 200)
            return null;

        if (content.Length > MaxOutputLength)
            content = content[..MaxOutputLength];

        return content;
    }

    public static string? ExtractImageUrl(string html, Uri sourceUri)
    {
        if (string.IsNullOrWhiteSpace(html))
            return null;

        if (html.Length > MaxInputLength)
            html = html[..MaxInputLength];

        var candidates = new[]
        {
            TryExtract(OgImagePropFirstRegex(), html),
            TryExtract(OgImageContentFirstRegex(), html),
            TryExtract(TwitterImageRegex(), html),
        };

        foreach (var candidate in candidates)
        {
            if (TryNormalizeImageUrl(candidate, sourceUri, out var normalized))
                return normalized;
        }

        foreach (Match img in FirstImgRegex().Matches(html))
        {
            if (TryNormalizeImageUrl(img.Groups[1].Value, sourceUri, out var normalized))
                return normalized;
        }

        return null;
    }

    public static string? ExtractVideoUrl(string html, Uri sourceUri)
    {
        if (string.IsNullOrWhiteSpace(html))
            return null;

        if (html.Length > MaxInputLength)
            html = html[..MaxInputLength];

        var candidates = new[]
        {
            TryExtract(OgVideoPropFirstRegex(), html),
            TryExtract(OgVideoContentFirstRegex(), html),
        };

        foreach (var candidate in candidates)
        {
            if (TryNormalizeVideoUrl(candidate, sourceUri, out var normalized))
                return normalized;
        }

        foreach (Match iframe in IframeSrcRegex().Matches(html))
        {
            if (TryNormalizeVideoUrl(iframe.Groups[1].Value, sourceUri, out var normalized))
                return normalized;
        }

        return null;
    }

    private static bool TryNormalizeImageUrl(string? rawUrl, Uri sourceUri, out string normalized)
    {
        normalized = "";
        if (string.IsNullOrWhiteSpace(rawUrl))
            return false;

        var url = System.Net.WebUtility.HtmlDecode(rawUrl).Trim();
        if (url.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            return false;
        if (url.EndsWith(".svg", StringComparison.OrdinalIgnoreCase))
            return false;
        if (url.Contains("/1x1.", StringComparison.OrdinalIgnoreCase))
            return false;

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
            uri = new Uri(sourceUri, url);

        normalized = uri.AbsoluteUri;
        return true;
    }

    private static bool TryNormalizeVideoUrl(string? rawUrl, Uri sourceUri, out string normalized)
    {
        normalized = "";
        if (string.IsNullOrWhiteSpace(rawUrl))
            return false;

        var url = System.Net.WebUtility.HtmlDecode(rawUrl).Trim();
        if (url.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            return false;

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
            uri = new Uri(sourceUri, url);

        if (uri.Scheme is not ("http" or "https"))
            return false;

        normalized = uri.AbsoluteUri;
        return true;
    }

    private static string? TryExtract(Regex regex, string html)
    {
        var match = regex.Match(html);
        return match.Success ? match.Groups[1].Value : null;
    }

    private static string? FindBestBlock(string html)
    {
        string? best = null;
        var bestScore = 2;

        foreach (Match openMatch in OpenTagRegex().Matches(html))
        {
            var contentStart = openMatch.Index + openMatch.Length;
            var endIndex = FindMatchingClose(html, openMatch.Index);
            if (endIndex < 0 || endIndex <= contentStart)
                continue;

            var inner = html[contentStart..endIndex];
            var score = ParagraphRegex().Count(inner);

            if (score > bestScore)
            {
                bestScore = score;
                best = inner;
            }
        }

        return best;
    }

    private static int FindMatchingClose(string html, int openTagStart)
    {
        var depth = 0;

        foreach (Match tag in TagRegex().Matches(html, openTagStart))
        {
            if (tag.Value.StartsWith("</", StringComparison.Ordinal))
            {
                depth--;
                if (depth == 0)
                    return tag.Index;
            }
            else
            {
                depth++;
            }
        }

        return -1;
    }
}
