using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class InquiryService(IInquiryRepository repository)
{
    public async Task<Result<int>> CreateAsync(CreateInquiryDto dto, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return Result<int>.Failure("Укажите имя");
        if (string.IsNullOrWhiteSpace(dto.Phone))
            return Result<int>.Failure("Укажите телефон");

        var inquiry = new Inquiry
        {
            Name = dto.Name.Trim(),
            Phone = dto.Phone.Trim(),
            Email = dto.Email?.Trim(),
            Message = dto.Message?.Trim() ?? string.Empty,
            CreatedAt = DateTime.UtcNow
        };

        var created = await repository.AddAsync(inquiry, ct);
        return Result<int>.Success(created.Id);
    }
}
