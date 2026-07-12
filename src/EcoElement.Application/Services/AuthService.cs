using System.Security.Cryptography;
using System.Text;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class AuthService(IUserRepository userRepository)
{
    public async Task<Result<User>> RegisterAsync(RegisterDto dto, CancellationToken ct = default)
    {
        var email = dto.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        if (!IsValidEmail(email))
            return Result<User>.Failure("Некорректный email");
        if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 8)
            return Result<User>.Failure("Пароль должен быть не менее 8 символов");
        if (string.IsNullOrWhiteSpace(dto.FirstName))
            return Result<User>.Failure("Укажите имя");

        if (await userRepository.ExistsAsync(email, ct))
            return Result<User>.Failure("Пользователь с таким email уже существует");

        var user = new User
        {
            Email = email,
            PasswordHash = HashPassword(dto.Password),
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName?.Trim(),
            Phone = dto.Phone?.Trim(),
        };

        return Result<User>.Success(await userRepository.AddAsync(user, ct));
    }

    private static bool IsValidEmail(string email) =>
        !string.IsNullOrWhiteSpace(email)
        && System.Net.Mail.MailAddress.TryCreate(email, out var parsed)
        && parsed.Address == email
        && parsed.Host.Contains('.');

    public async Task<Result<User>> LoginAsync(LoginDto dto, CancellationToken ct = default)
    {
        var user = await userRepository.GetByEmailAsync(dto.Email.Trim().ToLowerInvariant(), ct);

        if (user is null || !VerifyPassword(dto.Password, user.PasswordHash))
            return Result<User>.Failure("Неверный email или пароль");

        return Result<User>.Success(user);
    }

    public async Task<Result<User>> RefreshAsync(string refreshToken, CancellationToken ct = default)
    {
        var user = await userRepository.GetByRefreshTokenAsync(refreshToken, ct);

        if (user is null || user.RefreshTokenExpiresAt < DateTime.UtcNow)
            return Result<User>.Failure("Недействительный refresh token");

        return Result<User>.Success(user);
    }

    public async Task SaveRefreshTokenAsync(User user, string refreshToken, DateTime expiresAt, CancellationToken ct = default)
    {
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiresAt = expiresAt;
        await userRepository.UpdateAsync(user, ct);
    }

    public async Task RevokeRefreshTokenAsync(User user, CancellationToken ct = default)
    {
        user.RefreshToken = null;
        user.RefreshTokenExpiresAt = null;
        await userRepository.UpdateAsync(user, ct);
    }

    public async Task<Result<UserDto>> UpdateProfileAsync(int userId, UpdateProfileDto dto, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct);
        if (user is null)
            return Result<UserDto>.Failure("Пользователь не найден");

        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName?.Trim();
        user.Phone = dto.Phone?.Trim();

        await userRepository.UpdateAsync(user, ct);

        return Result<UserDto>.Success(MapToDto(user));
    }

    public async Task<Result<UserDto>> GetProfileAsync(int userId, CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct);
        if (user is null)
            return Result<UserDto>.Failure("Пользователь не найден");

        return Result<UserDto>.Success(MapToDto(user));
    }

    public static UserDto MapToDto(User user) => new()
    {
        Id = user.Id,
        Email = user.Email,
        FirstName = user.FirstName,
        LastName = user.LastName,
        Phone = user.Phone,
        Role = user.Role.ToString(),
    };

    private static string HashPassword(string password)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(password));
        return Convert.ToBase64String(hash);
    }

    private static bool VerifyPassword(string password, string hash)
    {
        var inputHash = SHA256.HashData(Encoding.UTF8.GetBytes(password));
        var storedHash = Convert.FromBase64String(hash);
        return CryptographicOperations.FixedTimeEquals(inputHash, storedHash);
    }
}