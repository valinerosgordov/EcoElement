namespace EcoElement.Application.DTOs;

public sealed record CertificateDto(int Id, string Title, string ImageUrl);
public sealed record PromotionDto(int Id, string Title, string? Description, string? ImageUrl);
