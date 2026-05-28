using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;

namespace EcoElement.Tests;

internal static class Build
{
    public static User User(
        int id = 1,
        string email = "test@test.com",
        string passwordHash = "hash",
        string firstName = "Test",
        decimal bonusBalance = 0m,
        DateTime? refreshTokenExpiresAt = null) => new()
    {
        Id = id,
        Email = email,
        PasswordHash = passwordHash,
        FirstName = firstName,
        BonusBalance = bonusBalance,
        RefreshTokenExpiresAt = refreshTokenExpiresAt,
    };

    public static User UserWithPassword(string password, string email = "test@test.com")
    {
        var hash = Convert.ToBase64String(
            System.Security.Cryptography.SHA256.HashData(
                System.Text.Encoding.UTF8.GetBytes(password)));
        return new User { Email = email, PasswordHash = hash, FirstName = "Test" };
    }
}