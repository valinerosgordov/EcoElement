using System.Security.Claims;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Infrastructure.Auth;

namespace EcoElement.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth");

        group.MapPost("/register", async (RegisterDto dto, AuthService authService, JwtTokenService jwtService) =>
        {
            var result = await authService.RegisterAsync(dto);
            return result.Match(
                user =>
                {
                    var accessToken = jwtService.GenerateAccessToken(user);
                    var refreshToken = JwtTokenService.GenerateRefreshToken();
                    authService.SaveRefreshTokenAsync(user, refreshToken, JwtTokenService.RefreshTokenExpiry).GetAwaiter().GetResult();

                    return Results.Ok(new AuthResponseDto
                    {
                        AccessToken = accessToken,
                        RefreshToken = refreshToken,
                        User = AuthService.MapToDto(user),
                    });
                },
                error => Results.BadRequest(new { error }));
        });

        group.MapPost("/login", async (LoginDto dto, AuthService authService, JwtTokenService jwtService) =>
        {
            var result = await authService.LoginAsync(dto);
            return result.Match(
                user =>
                {
                    var accessToken = jwtService.GenerateAccessToken(user);
                    var refreshToken = JwtTokenService.GenerateRefreshToken();
                    authService.SaveRefreshTokenAsync(user, refreshToken, JwtTokenService.RefreshTokenExpiry).GetAwaiter().GetResult();

                    return Results.Ok(new AuthResponseDto
                    {
                        AccessToken = accessToken,
                        RefreshToken = refreshToken,
                        User = AuthService.MapToDto(user),
                    });
                },
                error => Results.BadRequest(new { error }));
        });

        group.MapPost("/refresh", async (RefreshTokenDto dto, AuthService authService, JwtTokenService jwtService) =>
        {
            var result = await authService.RefreshAsync(dto.RefreshToken);
            return result.Match(
                user =>
                {
                    var accessToken = jwtService.GenerateAccessToken(user);
                    var newRefreshToken = JwtTokenService.GenerateRefreshToken();
                    authService.SaveRefreshTokenAsync(user, newRefreshToken, JwtTokenService.RefreshTokenExpiry).GetAwaiter().GetResult();

                    return Results.Ok(new AuthResponseDto
                    {
                        AccessToken = accessToken,
                        RefreshToken = newRefreshToken,
                        User = AuthService.MapToDto(user),
                    });
                },
                error => Results.Unauthorized());
        });

        group.MapGet("/me", async (ClaimsPrincipal claims, AuthService authService) =>
        {
            var userId = int.Parse(claims.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var result = await authService.GetProfileAsync(userId);
            return result.Match(
                user => Results.Ok(user),
                error => Results.NotFound(new { error }));
        }).RequireAuthorization();

        group.MapPut("/me", async (UpdateProfileDto dto, ClaimsPrincipal claims, AuthService authService) =>
        {
            var userId = int.Parse(claims.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var result = await authService.UpdateProfileAsync(userId, dto);
            return result.Match(
                user => Results.Ok(user),
                error => Results.BadRequest(new { error }));
        }).RequireAuthorization();
    }
}
