using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class ProductSlugTests
{
    [Fact]
    public async Task MissingSlug_IsGeneratedFromName_AndConflictsAreRejected()
    {
        var repository = Substitute.For<IProductRepository>();
        var service = new ProductService(repository);
        // Existing catalog cards may have no description; fixing their URL must still allow saves.
        var input = new AdminCreateProductDto { Name = "Домашняя аптечка", Slug = "", Description = "" };
        var result = await service.ValidateSlugAsync(input, ct: TestContext.Current.CancellationToken);
        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be("domashnyaya-aptechka");
        repository.GetBySlugAsync(result.Value!, Arg.Any<CancellationToken>()).Returns(new Product
        {
            Id = 5, Slug = result.Value!, Name = input.Name, Description = input.Description,
        });
        (await service.ValidateSlugAsync(input, ct: TestContext.Current.CancellationToken)).IsSuccess.Should().BeFalse();
        (await service.ValidateSlugAsync(input, 5, TestContext.Current.CancellationToken)).IsSuccess.Should().BeTrue();
    }
}
