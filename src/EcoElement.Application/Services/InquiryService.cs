using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class InquiryService(IInquiryRepository repository)
{
    public async Task<Result<int>> CreateAsync(CreateInquiryDto dto, CancellationToken ct = default)
    {
        var inquiry = new Inquiry
        {
            Name = dto.Name,
            Phone = dto.Phone,
            Email = dto.Email,
            Message = dto.Message,
            CreatedAt = DateTime.UtcNow
        };

        var created = await repository.AddAsync(inquiry, ct);
        return Result<int>.Success(created.Id);
    }
}
