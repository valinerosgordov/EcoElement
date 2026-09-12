namespace EcoElement.Application.DTOs;

public sealed record ReviewDto(
    int Id,
    string AuthorName,
    string Text,
    int Rating,
    int? ProductId,
    bool IsApproved,
    DateTime CreatedAt,
    string? VideoUrl = null,
    IReadOnlyList<string>? ImageUrls = null,
    IReadOnlyList<string>? ProductGroupKeys = null);

public sealed record CreateReviewDto(
    string AuthorName,
    string Text,
    int Rating,
    int? ProductId,
    string? ProductGroupKey = null);

public sealed record UpdateReviewGroupsDto(List<string> ProductGroupKeys);
