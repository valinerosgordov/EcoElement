using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using EcoElement.Infrastructure.Persistence;

namespace EcoElement.Infrastructure.Repositories;

public sealed class InquiryRepository(AppDbContext db) : IInquiryRepository
{
    public async Task<Inquiry> AddAsync(Inquiry inquiry, CancellationToken ct = default)
    {
        db.Inquiries.Add(inquiry);
        await db.SaveChangesAsync(ct);
        return inquiry;
    }
}
