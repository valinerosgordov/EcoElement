namespace EcoElement.Domain.Entities;

public sealed class Review
{
    public int Id { get; set; }
    public required string AuthorName { get; set; }
    public required string Text { get; set; }
    public int Rating { get; set; }
    public int? ProductId { get; set; }
    public Product? Product { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public bool IsApproved { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
