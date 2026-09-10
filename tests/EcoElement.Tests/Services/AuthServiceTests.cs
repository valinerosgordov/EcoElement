using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class AuthServiceTests
{
    private readonly IUserRepository _userRepo = Substitute.For<IUserRepository>();
    private readonly AuthService     _sut;

    public AuthServiceTests() => _sut = new AuthService(_userRepo);

    [Fact]
    public async Task RegisterAsync_EmailAlreadyExists_ReturnsFailure()
    {
        _userRepo.ExistsAsync("test@test.com", Arg.Any<CancellationToken>()).Returns(true);
        var result = await _sut.RegisterAsync(new() { Email = "test@test.com", Password = "password123", FirstName = "Ivan" });
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task RegisterAsync_NewEmail_AddsUser()
    {
        _userRepo.ExistsAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        _userRepo.AddAsync(Arg.Any<User>(), Arg.Any<CancellationToken>()).Returns(ci => ci.Arg<User>());

        var result = await _sut.RegisterAsync(new() { Email = " Ivan@Test.COM ", Password = "password123", FirstName = "Ivan" });

        result.IsSuccess.Should().BeTrue();
        result.Value!.Email.Should().Be("ivan@test.com");
        await _userRepo.Received(1).AddAsync(Arg.Any<User>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RegisterAsync_NormalizesEmailToLowercase()
    {
        _userRepo.ExistsAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        User? captured = null;
        _userRepo.AddAsync(Arg.Do<User>(u => captured = u), Arg.Any<CancellationToken>()).Returns(ci => ci.Arg<User>());

        await _sut.RegisterAsync(new() { Email = "UPPER@TEST.COM", Password = "password123", FirstName = "Ivan" });

        captured!.Email.Should().Be("upper@test.com");
    }

    [Theory]
    [InlineData("short")]        // < 8 chars
    [InlineData("")]
    public async Task RegisterAsync_WeakPassword_ReturnsFailure(string password)
    {
        _userRepo.ExistsAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        var result = await _sut.RegisterAsync(new() { Email = "ok@test.com", Password = password, FirstName = "Ivan" });
        result.IsSuccess.Should().BeFalse();
        await _userRepo.DidNotReceive().AddAsync(Arg.Any<User>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("missing@domain")]
    [InlineData("")]
    public async Task RegisterAsync_InvalidEmail_ReturnsFailure(string email)
    {
        _userRepo.ExistsAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns(false);
        var result = await _sut.RegisterAsync(new() { Email = email, Password = "password123", FirstName = "Ivan" });
        result.IsSuccess.Should().BeFalse();
        await _userRepo.DidNotReceive().AddAsync(Arg.Any<User>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task LoginAsync_UserNotFound_ReturnsFailure()
    {
        _userRepo.GetByEmailAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns((User?)null);
        var result = await _sut.LoginAsync(new() { Email = "no@test.com", Password = "pass" });
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task LoginAsync_WrongPassword_ReturnsFailure()
    {
        var user = Build.UserWithPassword("correct");
        _userRepo.GetByEmailAsync("test@test.com", Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.LoginAsync(new() { Email = "test@test.com", Password = "wrong" });
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task LoginAsync_CorrectCredentials_ReturnsUser()
    {
        var user = Build.UserWithPassword("secret123");
        _userRepo.GetByEmailAsync("test@test.com", Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.LoginAsync(new() { Email = "test@test.com", Password = "secret123" });
        result.IsSuccess.Should().BeTrue();
        result.Value.Should().BeSameAs(user);
    }

    [Theory]
    [InlineData(null, "password123")]
    [InlineData("", "password123")]
    [InlineData("  ", "password123")]
    [InlineData("test@test.com", null)]
    [InlineData("test@test.com", "")]
    public async Task LoginAsync_MissingCredentials_ReturnsFailure(string? email, string? password)
    {
        var result = await _sut.LoginAsync(new() { Email = email!, Password = password! });

        result.IsSuccess.Should().BeFalse();
        await _userRepo.DidNotReceive().GetByEmailAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task RefreshAsync_MissingToken_DoesNotLookUpAnAccount(string? token)
    {
        var result = await _sut.RefreshAsync(token!);

        result.IsSuccess.Should().BeFalse();
        await _userRepo.DidNotReceive().GetByRefreshTokenAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RefreshAsync_TokenNotFound_ReturnsFailure()
    {
        _userRepo.GetByRefreshTokenAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns((User?)null);
        var result = await _sut.RefreshAsync("invalid-token");
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task RefreshAsync_ExpiredToken_ReturnsFailure()
    {
        var user = Build.User(refreshTokenExpiresAt: DateTime.UtcNow.AddHours(-1));
        _userRepo.GetByRefreshTokenAsync("token", Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.RefreshAsync("token");
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task RefreshAsync_MissingExpiry_ReturnsFailure()
    {
        _userRepo.GetByRefreshTokenAsync("token", Arg.Any<CancellationToken>())
            .Returns(Build.User(refreshTokenExpiresAt: null));

        var result = await _sut.RefreshAsync("token");

        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task RefreshAsync_ValidToken_ReturnsUser()
    {
        var user = Build.User(refreshTokenExpiresAt: DateTime.UtcNow.AddDays(7));
        _userRepo.GetByRefreshTokenAsync("good-token", Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.RefreshAsync("good-token");
        result.IsSuccess.Should().BeTrue();
    }

    [Fact]
    public void MapToDto_MapsAllFields()
    {
        var user = new User { Id = 42, Email = "a@b.com", PasswordHash = "h", FirstName = "Ivan", LastName = "Ivanov", Phone = "+7999" };
        var dto = AuthService.MapToDto(user);
        dto.Id.Should().Be(42);
        dto.Email.Should().Be("a@b.com");
        dto.FirstName.Should().Be("Ivan");
        dto.LastName.Should().Be("Ivanov");
        dto.Phone.Should().Be("+7999");
    }


}
