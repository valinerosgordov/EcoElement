namespace EcoElement.Domain.Entities;

public sealed class Certificate
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string ImageUrl { get; set; }
    public DateOnly? ExpirationDate { get; set; }
}
