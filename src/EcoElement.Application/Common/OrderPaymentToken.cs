using System.Security.Cryptography;
using System.Text;

namespace EcoElement.Application.Common;

public static class OrderPaymentToken
{
    public static string Create() => Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32));

    public static string Hash(string token) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    public static bool Matches(string? token, string? expectedHash) =>
        token is { Length: 64 } && expectedHash is { Length: 64 }
        && CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(Hash(token)), Encoding.UTF8.GetBytes(expectedHash));
}
