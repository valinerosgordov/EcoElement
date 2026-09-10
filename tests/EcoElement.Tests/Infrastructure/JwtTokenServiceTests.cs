using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using EcoElement.Infrastructure.Auth;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace EcoElement.Tests.Infrastructure;

public sealed class JwtTokenServiceTests
{
    private const string TestKey = "EcoElement_Test_Signing_Key_0123456789";

    [Theory]
    [InlineData(false, TestKey, null, null)]
    [InlineData(false, TestKey, "CustomIssuer", "CustomAudience")]
    [InlineData(true, null, null, null)]
    [InlineData(true, "short", null, null)]
    public void AccessToken_UsesTheSameSettingsAsBearerValidation(
        bool isDevelopment, string? key, string? issuer, string? audience)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = key,
            ["Jwt:Issuer"] = issuer,
            ["Jwt:Audience"] = audience,
        }).Build();
        var settings = JwtSettings.FromConfiguration(configuration, isDevelopment);
        var token = new JwtTokenService(settings).GenerateAccessToken(Build.User(id: 42));

        var principal = new JwtSecurityTokenHandler().ValidateToken(token, new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = settings.Issuer,
            ValidAudience = settings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.Key)),
            ClockSkew = TimeSpan.Zero,
        }, out _);

        principal.FindFirstValue(ClaimTypes.NameIdentifier).Should().Be("42");
        settings.Issuer.Should().Be(issuer ?? "EcoElement");
        settings.Audience.Should().Be(audience ?? "EcoElement");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("short")]
    [InlineData("                                ")]
    public void Production_RejectsMissingOrWeakKeys(string? key)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = key,
        }).Build();

        var resolve = () => JwtSettings.FromConfiguration(configuration, isDevelopment: false);

        resolve.Should().Throw<InvalidOperationException>();
    }
}
