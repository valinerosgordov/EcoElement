using System.Security.Claims;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Infrastructure.Auth;

namespace EcoElement.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth").RequireRateLimiting("auth");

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
