namespace EcoElement.Domain.Entities;

public sealed class Review
{
    public int Id { get; set; }
    public required string AuthorName { get; set; }
    public required string Text { get; set; }

    /// <summary>Site-relative path or absolute URL of a video review; null for text-only reviews.</summary>
    public string? VideoUrl { get; set; }

    /// <summary>Site-relative photo paths (case-study before/after photos); null for text-only reviews.</summary>
    public List<string>? ImageUrls { get; set; }
    public int Rating { get; set; }
    public int? ProductId { get; set; }
    public List<string> ProductGroupKeys { get; set; } = [];
    public Product? Product { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public bool IsApproved { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
