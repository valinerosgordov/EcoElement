namespace EcoElement.Application.DTOs;

public sealed record RegisterDto
{
    public required string Email { get; init; }
    public required string Password { get; init; }
    public required string FirstName { get; init; }
    public string? LastName { get; init; }
    public string? Phone { get; init; }
}

public sealed record LoginDto
{
    public required string Email { get; init; }
    public required string Password { get; init; }
}

public sealed record AuthResponseDto
{
    public required string AccessToken { get; init; }
    public required string RefreshToken { get; init; }
    public required UserDto User { get; init; }
}

public sealed record RefreshTokenDto
{
    public required string RefreshToken { get; init; }
}

public sealed record UserDto
{
    public int Id { get; init; }
    public required string Email { get; init; }
    public required string FirstName { get; init; }
    public string? LastName { get; init; }
    public string? Phone { get; init; }
    public required string Role { get; init; }
}

public sealed record UpdateProfileDto
{
    public required string FirstName { get; init; }
    public string? LastName { get; init; }
    public string? Phone { get; init; }
}
