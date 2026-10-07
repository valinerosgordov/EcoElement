using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class BonusServiceTests
{
    private readonly IBonusRepository _bonusRepo = Substitute.For<IBonusRepository>();
    private readonly IUserRepository   _userRepo  = Substitute.For<IUserRepository>();
    private readonly BonusService      _sut;

    public BonusServiceTests()
    {
        _bonusRepo.GetByOrderAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns(new List<BonusTransaction>());
        _sut = new BonusService(_bonusRepo, _userRepo);
    }

    [Theory]
    [InlineData(BonusTransactionType.Earned)]
    [InlineData(BonusTransactionType.Refunded)]
    public async Task EarnAsync_PreviouslySettledOrder_DoesNotAwardAgain(BonusTransactionType type)
    {
        _bonusRepo.GetByOrderAsync(42, Arg.Any<CancellationToken>()).Returns(new List<BonusTransaction> { new() { Type = type } });
        await _sut.EarnAsync(1, 42, 1000m, TestContext.Current.CancellationToken);
        await _bonusRepo.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RefundCancelledOrder_ReturnsSpentAndReversesEarnedOnlyOnce()
    {
        var ledger = new List<BonusTransaction>
        {
            new() { Type = BonusTransactionType.Spent, Amount = -200m },
            new() { Type = BonusTransactionType.Earned, Amount = 40m },
        };
        _bonusRepo.GetByOrderAsync(42, Arg.Any<CancellationToken>()).Returns(ledger);
        _bonusRepo.AddTransactionAsync(Arg.Any<BonusTransaction>(), Arg.Any<CancellationToken>())
            .Returns(call => { ledger.Add(call.Arg<BonusTransaction>()); return Task.CompletedTask; });
        await _sut.RefundCancelledOrderAsync(1, 42, TestContext.Current.CancellationToken);
        await _sut.RefundCancelledOrderAsync(1, 42, TestContext.Current.CancellationToken);
        await _bonusRepo.Received(1).AdjustUserBalanceAsync(1, 160m, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SpendAsync_AmountZero_ReturnsFailure()
    {
        var result = await _sut.SpendAsync(1, 0m, 1, 1000m);
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task SpendAsync_AmountNegative_ReturnsFailure()
    {
        var result = await _sut.SpendAsync(1, -50m, 1, 1000m);
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task SpendAsync_ExceedsMaxSpendRate_ReturnsFailure()
    {
        var result = await _sut.SpendAsync(1, 310m, 1, orderTotal: 1000m);
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task SpendAsync_UserNotFound_ReturnsFailure()
    {
        _userRepo.GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns((User?)null);
        var result = await _sut.SpendAsync(1, 100m, 1, orderTotal: 1000m);
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task SpendAsync_InsufficientBalance_ReturnsFailure()
    {
        var user = Build.User(bonusBalance: 50m);
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.SpendAsync(1, 100m, 1, orderTotal: 1000m);
        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task SpendAsync_ValidRequest_AdjustsBalanceAndAddsTransaction()
    {
        _bonusRepo.TrySpendBalanceAsync(1, 100m, Arg.Any<CancellationToken>()).Returns(true);
        var user = Build.User(bonusBalance: 200m);
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);

        var result = await _sut.SpendAsync(1, 100m, 42, orderTotal: 1000m);

        result.IsSuccess.Should().BeTrue();
        await _bonusRepo.Received(1).TrySpendBalanceAsync(1, 100m, Arg.Any<CancellationToken>());
        await _bonusRepo.Received(1).AddTransactionAsync(
            Arg.Is<BonusTransaction>(t => t.Type == BonusTransactionType.Spent && t.OrderId == 42),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SpendAsync_ExactlyMaxAllowed_Succeeds()
    {
        _bonusRepo.TrySpendBalanceAsync(1, 300m, Arg.Any<CancellationToken>()).Returns(true);
        var user = Build.User(bonusBalance: 1000m);
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);
        var result = await _sut.SpendAsync(1, 300m, 1, orderTotal: 1000m);
        result.IsSuccess.Should().BeTrue();
    }

    [Fact]
    public async Task EarnAsync_UserNotFound_DoesNotAdjustBalance()
    {
        _userRepo.GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns((User?)null);
        await _sut.EarnAsync(1, 1, 1000m);
        await _bonusRepo.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task EarnAsync_ValidOrder_Earns5Percent()
    {
        var user = Build.User();
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);

        await _sut.EarnAsync(1, 42, 1000m);

        await _bonusRepo.Received(1).AdjustUserBalanceAsync(1, 50m, Arg.Any<CancellationToken>());
        await _bonusRepo.Received(1).AddTransactionAsync(
            Arg.Is<BonusTransaction>(t => t.Type == BonusTransactionType.Earned && t.Amount == 50m),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task EarnAsync_ZeroOrderTotal_DoesNotEarn()
    {
        var user = Build.User();
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);
        await _sut.EarnAsync(1, 1, 0m);
        await _bonusRepo.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GrantWelcomeBonusAsync_ValidUser_Grants100()
    {
        var user = Build.User();
        _userRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(user);

        await _sut.GrantWelcomeBonusAsync(1);

        await _bonusRepo.Received(1).AdjustUserBalanceAsync(1, 100m, Arg.Any<CancellationToken>());
        await _bonusRepo.Received(1).AddTransactionAsync(
            Arg.Is<BonusTransaction>(t => t.Type == BonusTransactionType.Welcome && t.Amount == 100m),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GrantWelcomeBonusAsync_UserNotFound_DoesNothing()
    {
        _userRepo.GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns((User?)null);
        await _sut.GrantWelcomeBonusAsync(99);
        await _bonusRepo.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>());
    }
}
