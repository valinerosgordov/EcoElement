using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class ProductSlugTests
{
    [Theory]
    [InlineData("action")]
    [InlineData("indications")]
    [InlineData("ingredients")]
    [InlineData("usage")]
    public async Task SectionTitles_RejectMoreThan120Characters(string section)
    {
        var service = new ProductService(Substitute.For<IProductRepository>());
        var input = new AdminCreateProductDto { Name = "Товар", Slug = "product", Description = "" };
        var title = new string('А', 121);
        input = section switch
        {
            "action" => input with { ActionTitle = title },
            "indications" => input with { IndicationsTitle = title },
            "ingredients" => input with { IngredientsTitle = title },
            _ => input with { UsageTitle = title },
        };

        var result = await service.ValidateSlugAsync(input, ct: TestContext.Current.CancellationToken);

        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("120");
    }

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
