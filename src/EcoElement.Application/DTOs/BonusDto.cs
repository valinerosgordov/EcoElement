namespace EcoElement.Application.DTOs;

public sealed record BonusBalanceDto
{
    public decimal Balance { get; init; }
    public required List<BonusTransactionDto> Transactions { get; init; }
}

public sealed record BonusTransactionDto
{
    public int Id { get; init; }
    public decimal Amount { get; init; }
    public required string Type { get; init; }
    public int? OrderId { get; init; }
    public string? Description { get; init; }
    public DateTime CreatedAt { get; init; }
}
