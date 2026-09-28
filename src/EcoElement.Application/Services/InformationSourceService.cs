using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class InformationSourceService(IInformationSourceRepository repository)
{
    public async Task<IReadOnlyList<InformationSourceDto>> GetActiveAsync(CancellationToken ct = default) =>
        (await repository.GetActiveAsync(ct)).Select(Map).ToList();

    public async Task<IReadOnlyList<InformationSourceDto>> GetAllAsync(CancellationToken ct = default) =>
        (await repository.GetAllAsync(ct)).Select(Map).ToList();

    public async Task<Result<InformationSourceDto>> CreateAsync(CreateInformationSourceDto dto, CancellationToken ct = default)
    {
        var name = dto.Name.Trim();
        if (name.Length is < 2 or > 200)
            return Result<InformationSourceDto>.Failure("Название источника должно содержать от 2 до 200 символов");

        var source = await repository.AddAsync(new InformationSource
        {
            Name = name,
            SortOrder = Math.Max(0, dto.SortOrder),
            IsActive = dto.IsActive,
        }, ct);
        return Result<InformationSourceDto>.Success(Map(source));
    }

    public async Task<Result<InformationSourceDto>> UpdateAsync(int id, UpdateInformationSourceDto dto, CancellationToken ct = default)
    {
        var source = await repository.GetByIdAsync(id, ct);
        if (source is null)
            return Result<InformationSourceDto>.Failure("Источник не найден");

        var name = dto.Name.Trim();
        if (name.Length is < 2 or > 200)
            return Result<InformationSourceDto>.Failure("Название источника должно содержать от 2 до 200 символов");

        source.Name = name;
        source.SortOrder = Math.Max(0, dto.SortOrder);
        source.IsActive = dto.IsActive;
        await repository.UpdateAsync(source, ct);
        return Result<InformationSourceDto>.Success(Map(source));
    }

    public async Task<Result<bool>> DeleteAsync(int id, CancellationToken ct = default)
    {
        var source = await repository.GetByIdAsync(id, ct);
        if (source is null)
            return Result<bool>.Failure("Источник не найден");

        await repository.DeleteAsync(source, ct);
        return Result<bool>.Success(true);
    }

    private static InformationSourceDto Map(InformationSource source) =>
        new(source.Id, source.Name, source.SortOrder, source.IsActive);
}
