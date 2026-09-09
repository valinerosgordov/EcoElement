using System.Security.Cryptography;
using System.Text;
using EcoElement.Application.Common;
using FluentAssertions;

namespace EcoElement.Tests.Common;

public sealed class PasswordHasherTests
{
    [Fact]
    public void Hash_ThenVerify_Succeeds()
    {
        var hash = PasswordHasher.Hash("correct horse battery staple");

        hash.Should().StartWith("pbkdf2$");
        PasswordHasher.Verify("correct horse battery staple", hash).Should().BeTrue();
        PasswordHasher.Verify("wrong", hash).Should().BeFalse();
        PasswordHasher.NeedsRehash(hash).Should().BeFalse();
    }

    [Fact]
    public void Hash_IsSaltedSoTwoHashesDiffer()
    {
        PasswordHasher.Hash("same").Should().NotBe(PasswordHasher.Hash("same"));
    }

    [Fact]
    public void Verify_AcceptsLegacyUnsaltedSha256AndFlagsForRehash()
    {
        // The unsalted single-round SHA-256 format that shipped before PBKDF2.
        var legacy = Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes("legacy-pass")));

        PasswordHasher.Verify("legacy-pass", legacy).Should().BeTrue();
        PasswordHasher.Verify("nope", legacy).Should().BeFalse();
        PasswordHasher.NeedsRehash(legacy).Should().BeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-base64-or-pbkdf2!!")]
    public void Verify_MalformedHash_ReturnsFalse(string stored)
    {
        PasswordHasher.Verify("anything", stored).Should().BeFalse();
    }
}
