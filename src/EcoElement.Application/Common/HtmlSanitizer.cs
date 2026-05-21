using System.Text.RegularExpressions;

namespace EcoElement.Application.Common;

public static partial class HtmlSanitizer
{
    private static readonly HashSet<string> AllowedTags = new(StringComparer.OrdinalIgnoreCase)
    {
        "p", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "strong", "em", "b", "i", "br",
    };

    [GeneratedRegex(@"<!--.*?-->", RegexOptions.Singleline)]
    private static partial Regex CommentsRegex();

    [GeneratedRegex(@"<script\b[^<]*(?:(?!</script>)<[^<]*)*</script>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex ScriptRegex();

    [GeneratedRegex(@"<style\b[^<]*(?:(?!</style>)<[^<]*)*</style>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
    private static partial Regex StyleRegex();

    [GeneratedRegex(@"</?([a-zA-Z0-9]+)(?:\s[^>]*)?>", RegexOptions.IgnoreCase)]
    private static partial Regex TagRegex();

    public static string? Sanitize(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return null;

        var cleaned = CommentsRegex().Replace(html, "");
        cleaned = ScriptRegex().Replace(cleaned, "");
        cleaned = StyleRegex().Replace(cleaned, "");

        cleaned = TagRegex().Replace(cleaned, match =>
        {
            var tag = match.Groups[1].Value;
            if (!AllowedTags.Contains(tag))
                return "";

            return match.Value.StartsWith("</", StringComparison.Ordinal)
                ? $"</{tag.ToLowerInvariant()}>"
                : tag.Equals("br", StringComparison.OrdinalIgnoreCase)
                    ? "<br>"
                    : $"<{tag.ToLowerInvariant()}>";
        });

        return cleaned.Trim();
    }
}
