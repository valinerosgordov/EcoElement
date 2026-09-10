using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Auth;

/// <summary>Resolved once at startup and shared by token issuance and validation.</summary>
public sealed record JwtSettings
{
    public required string Key { get; init; }
    public required string Issuer { get; init; }
    public required string Audience { get; init; }

    public static JwtSettings FromConfiguration(IConfiguration configuration, bool isDevelopment)
    {
        var key = configuration["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(key) || key.Length < 32)
        {
            if (!isDevelopment)
                throw new InvalidOperationException("Jwt:Key is missing or shorter than 32 chars — set a strong key in configuration.");

            key = "EcoElement_Dev_Only_Insecure_Signing_Key_0123456789";
        }

        return new JwtSettings
        {
            Key = key,
            Issuer = configuration["Jwt:Issuer"] ?? "EcoElement",
            Audience = configuration["Jwt:Audience"] ?? "EcoElement",
        };
    }
}
