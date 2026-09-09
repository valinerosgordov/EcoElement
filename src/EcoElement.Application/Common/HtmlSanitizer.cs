using GanssSanitizer = Ganss.Xss.HtmlSanitizer;

namespace EcoElement.Application.Common;

/// <summary>
/// Sanitizes untrusted / imported HTML before it is stored and rendered via
/// dangerouslySetInnerHTML. Backed by AngleSharp (Ganss.Xss.HtmlSanitizer) — a real
/// DOM-based sanitizer — instead of regex, which was defeated by slash-obfuscated
/// tags such as &lt;img/src=x/onerror=...&gt; (stored XSS).
/// </summary>
public static class HtmlSanitizer
{
    private static readonly string[] AllowedTags =
        ["p", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "strong", "em", "b", "i", "br"];

    private static readonly GanssSanitizer Sanitizer = CreateSanitizer();

    private static GanssSanitizer CreateSanitizer()
    {
        // Start from an empty allow-list and permit only the formatting tags the blog
        // needs — no attributes, no CSS, no URI schemes, so no event handlers,
        // javascript:/data: URIs, styles or scripts can survive.
        var sanitizer = new GanssSanitizer();
        sanitizer.AllowedTags.Clear();
        foreach (var tag in AllowedTags)
            sanitizer.AllowedTags.Add(tag);
        sanitizer.AllowedAttributes.Clear();
        sanitizer.AllowedCssProperties.Clear();
        sanitizer.AllowedSchemes.Clear();
        sanitizer.AllowedAtRules.Clear();
        return sanitizer;
    }

    public static string? Sanitize(string? html)
    {
        if (string.IsNullOrWhiteSpace(html))
            return null;

        var cleaned = Sanitizer.Sanitize(html).Trim();
        return cleaned.Length == 0 ? null : cleaned;
    }
}
