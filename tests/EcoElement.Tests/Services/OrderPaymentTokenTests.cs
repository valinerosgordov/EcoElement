using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class OrderPaymentTokenTests
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Checkout_IssuesScopedTokenOnce_StoresHashAndOmitsTokenFromListing(bool guest)
    {
        var ct = TestContext.Current.CancellationToken;
        var orders = Substitute.For<IOrderRepository>();
        var products = Substitute.For<IProductRepository>();
        var users = Substitute.For<IUserRepository>();
        var payments = Substitute.For<IPaymentRepository>();
        var transaction = Substitute.For<IUnitOfWork>();
        transaction.ExecuteInTransactionAsync(Arg.Any<Func<CancellationToken, Task<Result<OrderDto>>>>(), Arg.Any<CancellationToken>())
            .Returns(call => call.ArgAt<Func<CancellationToken, Task<Result<OrderDto>>>>(0)(call.ArgAt<CancellationToken>(1)));
        products.GetAllIncludingUnavailableAsync(Arg.Any<CancellationToken>()).Returns(new List<Product>
        {
            new() { Id = 1, Name = "Пастила", Slug = "pastila", Description = "50 г", Price = 350m, IsAvailable = true },
        });
        Order? saved = null;
        orders.AddAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>()).Returns(call =>
        {
            saved = call.Arg<Order>(); saved.Id = 10; return saved;
        });
        var service = new OrderService(orders, products, users, payments,
            new BonusService(Substitute.For<IBonusRepository>(), users), transaction);
        List<CreateOrderItemDto> items = [new() { ProductId = 1, Quantity = 1 }];
        var result = guest
            ? await service.CreateGuestAsync(new CreateGuestOrderDto
            {
                Name = "Test", Phone = "+79990000000", ShippingAddress = "Test address",
                AgreeOffer = true, AgreePersonalData = true, Items = items,
            }, ct)
            : await service.CreateAsync(42, new CreateOrderDto
            {
                Phone = "+79990000000", ShippingAddress = "Test address",
                AgreeOffer = true, AgreePersonalData = true, Items = items,
            }, ct);
        result.IsSuccess.Should().BeTrue();
        var token = result.Value!.PaymentAccessToken;
        token.Should().HaveLength(64);
        saved!.PaymentAccessTokenHash.Should().NotBe(token);
        OrderPaymentToken.Matches(token, saved.PaymentAccessTokenHash).Should().BeTrue();
        OrderPaymentToken.Matches(OrderPaymentToken.Create(), saved.PaymentAccessTokenHash).Should().BeFalse();
        orders.GetByUserIdAsync(42, Arg.Any<CancellationToken>()).Returns(new List<Order> { saved });
        var listing = await service.GetByUserAsync(42, ct);
        listing.Value!.Single().PaymentAccessToken.Should().BeNull();
    }
}
