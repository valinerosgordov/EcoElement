using System.Security.Cryptography;
using System.Text;

namespace EcoElement.Application.Common;

/// <summary>
/// Salted PBKDF2 password hashing. Verifies both the current format
/// ("pbkdf2$iterations$salt$key") and legacy unsalted single-round SHA-256 hashes,
/// so existing accounts keep working and can be transparently upgraded on login
/// (see <see cref="NeedsRehash"/>).
/// </summary>
public static class PasswordHasher
{
    private const string Prefix = "pbkdf2";
    private const int SaltSize = 16;
    private const int KeySize = 32;
    private const int Iterations = 100_000;
    private static readonly HashAlgorithmName Algorithm = HashAlgorithmName.SHA256;

    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var key = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, Algorithm, KeySize);
        return $"{Prefix}${Iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(key)}";
    }

    public static bool Verify(string password, string storedHash)
    {
        if (string.IsNullOrEmpty(storedHash))
            return false;

        return IsLegacy(storedHash)
            ? VerifyLegacySha256(password, storedHash)
            : VerifyPbkdf2(password, storedHash);
    }

    /// <summary>True for legacy hashes that should be re-hashed after a successful login.</summary>
    public static bool NeedsRehash(string storedHash) => IsLegacy(storedHash);

    private static bool IsLegacy(string storedHash) =>
        !storedHash.StartsWith(Prefix + "$", StringComparison.Ordinal);

    private static bool VerifyPbkdf2(string password, string stored)
    {
        var parts = stored.Split('$');
        if (parts.Length != 4 || !int.TryParse(parts[1], out var iterations))
            return false;

        byte[] salt, expected;
        try
        {
            salt = Convert.FromBase64String(parts[2]);
            expected = Convert.FromBase64String(parts[3]);
        }
        catch (FormatException)
        {
            return false;
        }

        var actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, Algorithm, expected.Length);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }

    private static bool VerifyLegacySha256(string password, string stored)
    {
        byte[] storedHash;
        try
        {
            storedHash = Convert.FromBase64String(stored);
        }
        catch (FormatException)
        {
            return false;
        }

        var inputHash = SHA256.HashData(Encoding.UTF8.GetBytes(password));
        return storedHash.Length == inputHash.Length
            && CryptographicOperations.FixedTimeEquals(inputHash, storedHash);
    }
}
