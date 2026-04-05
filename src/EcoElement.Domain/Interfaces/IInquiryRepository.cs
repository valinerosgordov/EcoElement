using EcoElement.Domain.Entities;

namespace EcoElement.Domain.Interfaces;

public interface IInquiryRepository
{
    Task<Inquiry> AddAsync(Inquiry inquiry, CancellationToken ct = default);
}
