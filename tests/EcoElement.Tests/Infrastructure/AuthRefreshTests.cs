using System.Text.Json;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Persistence;
using EcoElement.Infrastructure.Repositories;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Tests.Infrastructure;

public sealed class AuthRefreshTests
{
    [Fact]
    public async Task RefreshAsync_JsonNullCannotAuthenticateAnAdminWithoutARefreshToken()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(connection).Options);
        await db.Database.EnsureCreatedAsync();

        var admin = Build.User();
        admin.Role = UserRole.Admin;
        db.Users.Add(admin);
        await db.SaveChangesAsync();

        var dto = JsonSerializer.Deserialize<RefreshTokenDto>("{\"RefreshToken\":null}")!;
        var auth = new AuthService(new UserRepository(db));

        var result = await auth.RefreshAsync(dto.RefreshToken);

        result.IsSuccess.Should().BeFalse();
        result.Value.Should().BeNull();
    }
}
