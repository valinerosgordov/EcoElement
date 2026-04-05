namespace EcoElement.Application.DTOs;

public sealed record CreateInquiryDto(
    string Name,
    string Phone,
    string? Email,
    string? Message);
