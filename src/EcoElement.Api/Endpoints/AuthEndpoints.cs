using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Infrastructure.Email;
using EcoElement.Infrastructure.Auth;
using EcoElement.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth").RequireRateLimiting("auth");

        group.MapPost("/forgot-password", async (ForgotPasswordDto dto, AppDbContext db, IPasswordResetEmailSender emailSender, IConfiguration configuration, ILoggerFactory loggerFactory, CancellationToken ct) =>
        {
            var email = dto.Email?.Trim().ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(email))
            {
                try
                {
                    var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
                    var siteOrigin = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()?
                        .Select(origin => Uri.TryCreate(origin, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps ? uri.GetLeftPart(UriPartial.Authority) : null)
                        .FirstOrDefault(origin => origin is not null);
                    if (user is not null && siteOrigin is not null)
                    {
                        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
                        var now = DateTime.UtcNow;
                        db.PasswordResetTokens.RemoveRange(db.PasswordResetTokens.Where(t => t.UserId == user.Id && t.UsedAtUtc == null));
                        db.PasswordResetTokens.Add(new PasswordResetToken
                        {
                            UserId = user.Id,
                            TokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))),
                            CreatedAtUtc = now,
                            ExpiresAtUtc = now.AddMinutes(30),
                        });
                        await db.SaveChangesAsync(ct);
                        var resetUrl = $"{siteOrigin}/reset-password?token={Uri.EscapeDataString(token)}";
                        await emailSender.SendAsync(user.Email, resetUrl, ct);
                    }
                }
                catch (Exception ex)
                {
                    loggerFactory.CreateLogger("PasswordRecovery").LogError(ex, "Password recovery request could not be completed");
                }
            }
            return Results.Ok(new { message = "Если аккаунт с таким email существует, на него отправлена ссылка для восстановления пароля." });
        });

        group.MapPost("/reset-password", async (ResetPasswordDto dto, AppDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(dto.Token) || string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 8)
                return Results.BadRequest(new { error = "Укажите действительную ссылку и пароль не короче 8 символов." });

            var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(dto.Token)));
            var now = DateTime.UtcNow;
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            var reset = await db.PasswordResetTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, ct);
            if (reset is null || reset.UsedAtUtc is not null || reset.ExpiresAtUtc <= now)
                return Results.BadRequest(new { error = "Ссылка недействительна или срок её действия истёк. Запросите новую." });

            var claimed = await db.PasswordResetTokens
                .Where(t => t.Id == reset.Id && t.UsedAtUtc == null && t.ExpiresAtUtc > now)
                .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.UsedAtUtc, now), ct);
            if (claimed != 1)
                return Results.BadRequest(new { error = "Ссылка недействительна или уже использована. Запросите новую." });

            var user = await db.Users.FirstOrDefaultAsync(u => u.Id == reset.UserId, ct);
            if (user is null)
                return Results.BadRequest(new { error = "Ссылка недействительна. Запросите новую." });
            user.PasswordHash = PasswordHasher.Hash(dto.Password);
            user.RefreshToken = null;
            user.RefreshTokenExpiresAt = null;
            await db.SaveChangesAsync(ct);
            await db.PasswordResetTokens.Where(t => t.UserId == user.Id && t.Id != reset.Id && t.UsedAtUtc == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.UsedAtUtc, now), ct);
            await transaction.CommitAsync(ct);
            return Results.Ok(new { message = "Пароль изменён. Теперь войдите с новым паролем." });
        });

        group.MapPost("/register", async (RegisterDto dto, AuthService authService, JwtTokenService jwtService, CancellationToken ct) =>
        {
            var result = await authService.RegisterAsync(dto, ct);
            if (!result.IsSuccess)
                return Results.BadRequest(new { error = result.Error });

            var user = result.Value!;
            var accessToken = jwtService.GenerateAccessToken(user);
            var refreshToken = JwtTokenService.GenerateRefreshToken();
            await authService.SaveRefreshTokenAsync(user, refreshToken, JwtTokenService.RefreshTokenExpiry, ct);

            return Results.Ok(new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken,
                User = AuthService.MapToDto(user),
            });
        });

        group.MapPost("/login", async (LoginDto dto, AuthService authService, JwtTokenService jwtService, CancellationToken ct) =>
        {
            var result = await authService.LoginAsync(dto, ct);
            if (!result.IsSuccess)
                return Results.BadRequest(new { error = result.Error });

            var user = result.Value!;
            var accessToken = jwtService.GenerateAccessToken(user);
            var refreshToken = JwtTokenService.GenerateRefreshToken();
            await authService.SaveRefreshTokenAsync(user, refreshToken, JwtTokenService.RefreshTokenExpiry, ct);

            return Results.Ok(new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken,
                User = AuthService.MapToDto(user),
            });
        });

        group.MapPost("/refresh", async (RefreshTokenDto dto, AuthService authService, JwtTokenService jwtService, CancellationToken ct) =>
        {
            var result = await authService.RefreshAsync(dto.RefreshToken, ct);
            if (!result.IsSuccess)
                return Results.Unauthorized();

            var user = result.Value!;
            var accessToken = jwtService.GenerateAccessToken(user);
            var newRefreshToken = JwtTokenService.GenerateRefreshToken();
            await authService.SaveRefreshTokenAsync(user, newRefreshToken, JwtTokenService.RefreshTokenExpiry, ct);

            return Results.Ok(new AuthResponseDto
            {
                AccessToken = accessToken,
                RefreshToken = newRefreshToken,
                User = AuthService.MapToDto(user),
            });
        });

        group.MapGet("/me", async (ClaimsPrincipal claims, AuthService authService, CancellationToken ct) =>
        {
            if (!int.TryParse(claims.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();
            var result = await authService.GetProfileAsync(userId, ct);
            return result.Match(
                user => Results.Ok(user),
                error => Results.NotFound(new { error }));
        }).RequireAuthorization();

        group.MapPut("/me", async (UpdateProfileDto dto, ClaimsPrincipal claims, AuthService authService, CancellationToken ct) =>
        {
            if (!int.TryParse(claims.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
                return Results.Unauthorized();
            var result = await authService.UpdateProfileAsync(userId, dto, ct);
            return result.Match(
                user => Results.Ok(user),
                error => Results.BadRequest(new { error }));
        }).RequireAuthorization();
    }
}

public sealed record ForgotPasswordDto(string Email);
public sealed record ResetPasswordDto(string Token, string Password);
