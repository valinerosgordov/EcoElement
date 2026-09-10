using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Parsing;
using FluentAssertions;
using System.Net;

namespace EcoElement.Tests.Infrastructure;

public sealed class BlogArticleParserTests
{
    private static BlogArticleParser Build(HttpStatusCode status, string html)
    {
        var handler = new FakeHandler(status, html);
        return new BlogArticleParser(new HttpClient(handler));
    }

    [Fact]
    public async Task ParseAsync_InvalidUrl_ReturnsFailure()
    {
        var result = await Build(HttpStatusCode.OK, "").ParseAsync("not-a-url");
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task ParseAsync_FtpScheme_ReturnsFailure()
    {
        var result = await Build(HttpStatusCode.OK, "").ParseAsync("ftp://example.com/file");
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task ParseAsync_ServerError_ReturnsFailure()
    {
        var result = await Build(HttpStatusCode.InternalServerError, "<html></html>").ParseAsync("https://example.com");
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task ParseAsync_ExtractsTitleFromOgTag()
    {
        const string html = @"<html><head><meta property=""og:title"" content=""OG Title""/><title>Page Title</title></head><body><p>Some content</p></body></html>";
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://example.com/article");
        result.IsSuccess.Should().BeTrue();
        result.Value!.Title.Should().Be("OG Title");
    }

    [Fact]
    public async Task ParseAsync_FallsBackToTitleTag()
    {
        const string html = "<html><head><title>Page Title</title></head><body><p>Content</p></body></html>";
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://example.com/article");
        result.IsSuccess.Should().BeTrue();
        result.Value!.Title.Should().Be("Page Title");
    }

    [Fact]
    public async Task ParseAsync_VideoPath_SetsDoctorsCategory()
    {
        const string html = "<html><head><title>Video</title></head><body><p>text</p></body></html>";
        // The HTTP response is fake; a literal address also avoids external DNS.
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://203.0.113.1/blog/video/my-video/");
        result.IsSuccess.Should().BeTrue();
        result.Value!.Category.Should().Be(BlogArticleCategory.Doctors);
    }

    [Fact]
    public async Task ParseAsync_TruncatesLongExcerpt()
    {
        var longDesc = new string('x', 800);
        var html = $@"<html><head><meta name=""description"" content=""{longDesc}""/><title>Test</title></head><body><p>text</p></body></html>";
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://example.com");
        result.IsSuccess.Should().BeTrue();
        result.Value!.Excerpt.Length.Should().BeLessOrEqualTo(703);
    }

    [Fact]
    public async Task ParseAsync_GeneratesSlugFromTitle()
    {
        const string html = "<html><head><title>Test Article</title></head><body><p>text</p></body></html>";
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://example.com");
        result.IsSuccess.Should().BeTrue();
        result.Value!.Slug.Should().MatchRegex(@"^[a-z0-9\-]+$");
    }

    [Fact]
    public async Task ParseAsync_SourceName_StripsWww()
    {
        const string html = "<html><head><title>Test</title></head><body><p>x</p></body></html>";
        var result = await Build(HttpStatusCode.OK, html).ParseAsync("https://www.example.com/article");
        result.IsSuccess.Should().BeTrue();
        result.Value!.SourceName.Should().Be("example.com");
    }
}

file sealed class FakeHandler(HttpStatusCode code, string body) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage _, CancellationToken __)
        => Task.FromResult(new HttpResponseMessage(code)
        {
            Content = new StringContent(body, System.Text.Encoding.UTF8, "text/html"),
        });
}
