using EcoElement.Application.Common;
using FluentAssertions;

namespace EcoElement.Tests.Common;

public sealed class HtmlSanitizerTests
{
    [Fact]
    public void Sanitize_SlashObfuscatedImg_StripsPayload()
    {
        // The regex sanitizer this replaced let this through verbatim (stored XSS).
        const string malicious = "<p>hi</p><img/src=x/onerror=alert(document.cookie)>";

        var result = HtmlSanitizer.Sanitize(malicious);

        result.Should().NotBeNull();
        result!.Should().NotContain("onerror");
        result.Should().NotContain("<img");
        result.Should().Contain("<p>hi</p>");
    }

    [Theory]
    [InlineData("<script>alert(1)</script>")]
    [InlineData("<img src=x onerror=alert(1)>")]
    [InlineData("<a href=\"javascript:alert(1)\">x</a>")]
    [InlineData("<div onclick=\"steal()\">x</div>")]
    [InlineData("<svg><script>alert(1)</script></svg>")]
    public void Sanitize_KnownVectors_RemoveExecutableContent(string payload)
    {
        var result = HtmlSanitizer.Sanitize(payload) ?? string.Empty;

        result.Should().NotContainAny("onerror", "onclick", "javascript:", "<script", "<svg");
    }

    [Fact]
    public void Sanitize_MathMlMutationVector_RemovesForeignContentBeforeSerialization()
    {
        // GHSA-pgww-w46g-26qg: malformed foreign content can change meaning after serialization.
        const string payload = "<math><annotation-xml encoding=\"text/html\"><title><a encoding=\"</title><img src=x onerror=alert()>\"></annotation-xml></math>";

        var result = HtmlSanitizer.Sanitize(payload) ?? string.Empty;

        result.Should().NotContainAny("<math", "<annotation-xml", "<title", "<img", "onerror", "encoding=");
        (HtmlSanitizer.Sanitize(result) ?? string.Empty).Should().Be(result);
    }

    [Fact]
    public void Sanitize_AllowedFormattingTags_ArePreserved()
    {
        const string html = "<p>Текст <strong>жирный</strong> и <em>курсив</em></p><ul><li>раз</li></ul>";

        var result = HtmlSanitizer.Sanitize(html);

        result.Should().Contain("<strong>жирный</strong>");
        result.Should().Contain("<li>раз</li>");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Sanitize_EmptyInput_ReturnsNull(string? input)
    {
        HtmlSanitizer.Sanitize(input).Should().BeNull();
    }
}
