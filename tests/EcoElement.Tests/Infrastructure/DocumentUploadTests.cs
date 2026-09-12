using System.IO.Compression;
using System.Text;
using EcoElement.Api.Endpoints;
using FluentAssertions;

namespace EcoElement.Tests.Infrastructure;

public sealed class DocumentUploadTests
{
    [Theory]
    [InlineData("%PDF-1.7\n%%EOF", ".pdf", true)]
    [InlineData("<html>not a PDF</html>", ".pdf", false)]
    [InlineData("%PDF", ".pdf", false)]
    [InlineData("%PDF-1.7\n%%EOF", ".html", false)]
    public async Task Signature_MatchesActualFile(string content, string extension, bool expected)
    {
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(content));
        (await DocumentEndpoints.HasDocumentSignatureAsync(stream, extension)).Should().Be(expected);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Pptx_RequiresPowerPointEntries(bool presentation)
    {
        using var stream = new MemoryStream();
        using (var archive = new ZipArchive(stream, ZipArchiveMode.Create, true))
        {
            archive.CreateEntry("[Content_Types].xml");
            archive.CreateEntry(presentation ? "ppt/presentation.xml" : "word/document.xml");
        }
        stream.Position = 0;
        (await DocumentEndpoints.HasDocumentSignatureAsync(stream, ".pptx")).Should().Be(presentation);
    }
}
