using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class BonusService(IBonusRepository bonusRepo, IUserRepository userRepo)
{
    public const decimal EarnRate = 0.05m;
    public const decimal MaxSpendRate = 0.30m;

    public async Task<BonusBalanceDto> GetBalanceAsync(int userId, CancellationToken ct = default)
    {
        var user = await userRepo.GetByIdAsync(userId, ct);
        var transactions = await bonusRepo.GetByUserAsync(userId, 50, ct);

        return new BonusBalanceDto
        {
            Balance = user?.BonusBalance ?? 0,
            Transactions = transactions.Select(t => new BonusTransactionDto
            {
                Id = t.Id,
                Amount = t.Amount,
                Type = t.Type.ToString(),
                OrderId = t.OrderId,
                Description = t.Description,
                CreatedAt = t.CreatedAt,
            }).ToList(),
        };
    }

    public async Task<Result<bool>> SpendAsync(int userId, decimal amount, int orderId, decimal orderTotal, CancellationToken ct = default)
    {
        if (amount <= 0) return Result<bool>.Failure("Сумма должна быть больше 0");

        var maxSpend = orderTotal * MaxSpendRate;
        if (amount > maxSpend)
            return Result<bool>.Failure($"Можно списать не более {maxSpend:F0}₽ ({MaxSpendRate * 100}% от заказа)");

        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null) return Result<bool>.Failure("Пользователь не найден");
        if (user.BonusBalance < amount) return Result<bool>.Failure("Недостаточно бонусов");

        await bonusRepo.AdjustUserBalanceAsync(userId, -amount, ct);
        await bonusRepo.AddTransactionAsync(new BonusTransaction
        {
            UserId = userId,
            Amount = -amount,
            Type = BonusTransactionType.Spent,
            OrderId = orderId,
            Description = $"Списание за заказ #{orderId}",
        }, ct);

        return Result<bool>.Success(true);
    }

    public async Task EarnAsync(int userId, int orderId, decimal orderTotal, CancellationToken ct = default)
    {
        var amount = Math.Round(orderTotal * EarnRate, 2);
        if (amount <= 0) return;

        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null) return;

        await bonusRepo.AdjustUserBalanceAsync(userId, amount, ct);
        await bonusRepo.AddTransactionAsync(new BonusTransaction
        {
            UserId = userId,
            Amount = amount,
            Type = BonusTransactionType.Earned,
            OrderId = orderId,
            Description = $"Начисление за заказ #{orderId} (5%)",
        }, ct);
    }

    public async Task GrantWelcomeBonusAsync(int userId, CancellationToken ct = default)
    {
        const decimal welcomeAmount = 100m;
        var user = await userRepo.GetByIdAsync(userId, ct);
        if (user is null) return;

        await bonusRepo.AdjustUserBalanceAsync(userId, welcomeAmount, ct);
        await bonusRepo.AddTransactionAsync(new BonusTransaction
        {
            UserId = userId,
            Amount = welcomeAmount,
            Type = BonusTransactionType.Welcome,
            Description = "Приветственный бонус",
        }, ct);
    }
}
