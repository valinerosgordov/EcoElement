using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class PaymentRetryTests
{
    private readonly IOrderRepository orders = Substitute.For<IOrderRepository>();
    private readonly IPaymentRepository payments = Substitute.For<IPaymentRepository>();
    private readonly IProductRepository products = Substitute.For<IProductRepository>();
    private readonly IPaymentGateway gateway = Substitute.For<IPaymentGateway>();
    private readonly IUnitOfWork transactions = Substitute.For<IUnitOfWork>();
    private PaymentService CreateService() => new(orders, payments, products, gateway, transactions, Substitute.For<ILogger<PaymentService>>(), new BonusService(Substitute.For<IBonusRepository>(), Substitute.For<IUserRepository>()));
    private readonly Order order = new() { Id = 1, TotalAmount = 350m, Items = [new OrderItem { ProductId = 1, Quantity = 1, UnitPrice = 350m }] };
    private static GatewayPayment Remote(PaymentStatus status) => new() { Id = "payment-1", Status = status, Amount = 350m, MetadataOrderId = 1, ConfirmationUrl = "https://yoomoney.ru/checkout/test" };

    public PaymentRetryTests()
    {
        gateway.IsEnabled.Returns(true);
        orders.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        products.GetAllIncludingUnavailableAsync(Arg.Any<CancellationToken>()).Returns(new List<Product>());
        payments.GetOrAddAttemptAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>()).Returns(call => call.Arg<Payment>());
        transactions.ExecuteInTransactionAsync(Arg.Any<Func<CancellationToken, Task<Result<bool>>>>(), Arg.Any<CancellationToken>())
            .Returns(call => call.ArgAt<Func<CancellationToken, Task<Result<bool>>>>(0)(call.ArgAt<CancellationToken>(1)));
    }

    [Theory]
    [InlineData(PaymentStatus.Succeeded)]
    [InlineData(PaymentStatus.WaitingForCapture)]
    public async Task ExistingPayment_AlreadyPaidOrAwaitingCapture_NeverCreatesReplacement(PaymentStatus remoteStatus)
    {
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "payment-1", Amount = 350m };
        payments.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(payment);
        gateway.GetPaymentAsync("payment-1", Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Success(Remote(remoteStatus)));
        var result = await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken);
        result.IsSuccess.Should().BeFalse();
        await gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
        if (remoteStatus == PaymentStatus.Succeeded)
        {
            payment.Status.Should().Be(PaymentStatus.Succeeded);
            order.Status.Should().Be(OrderStatus.Confirmed);
        }
    }

    [Fact]
    public async Task CancelledBeforeReservation_DoesNotCreatePayment()
    {
        orders.When(repo => repo.ReloadAsync(order, Arg.Any<CancellationToken>()))
            .Do(_ => order.Status = OrderStatus.Cancelled);
        var result = await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken);
        result.IsSuccess.Should().BeFalse();
        await payments.DidNotReceive().GetOrAddAttemptAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>());
        await gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task StatusLookupFailure_DoesNotCreateReplacementOrAcknowledgeWebhook()
    {
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "payment-1", Amount = 350m };
        payments.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(payment);
        payments.GetByGatewayPaymentIdAsync("payment-1", Arg.Any<CancellationToken>()).Returns(payment);
        gateway.GetPaymentAsync("payment-1", Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Failure("timeout"));
        var service = CreateService();
        (await service.InitiateAsync(1, TestContext.Current.CancellationToken)).IsSuccess.Should().BeFalse();
        (await service.HandleNotificationAsync("payment-1", TestContext.Current.CancellationToken)).Should().BeFalse();
        await gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task TimedOutCreation_RestartReusesFrozenRequestAndKey()
    {
        Payment? saved = null;
        payments.GetOrAddAttemptAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>()).Returns(call => saved = call.Arg<Payment>());
        var requests = new List<GatewayPaymentRequest>();
        gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>()).Returns(call =>
        {
            requests.Add(call.Arg<GatewayPaymentRequest>());
            return requests.Count == 1 ? Result<GatewayPayment>.Failure("timeout") : Result<GatewayPayment>.Success(Remote(PaymentStatus.Pending));
        });
        (await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken)).IsSuccess.Should().BeFalse();
        saved.Should().NotBeNull();
        payments.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(saved);
        // Product/order edits must not change the retried gateway payload.
        order.TotalAmount = 999m;
        (await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken)).IsSuccess.Should().BeTrue();
        requests.Should().HaveCount(2);
        JsonSerializer.Serialize(requests[1]).Should().Be(JsonSerializer.Serialize(requests[0]));
        requests[0].IdempotenceKey.Should().HaveLength(64);
        requests[1].Amount.Should().Be(350m);
    }

    [Fact]
    public async Task UnresolvedAttemptOutsideIdempotencyWindow_FailsClosed()
    {
        payments.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(new Payment
        {
            OrderId = 1, GatewayPaymentId = "attempt:old", RequestJson = "{}", CreatedAt = DateTime.UtcNow.AddHours(-24),
        });
        (await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken)).IsSuccess.Should().BeFalse();
        await gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ConfirmedCancellation_AllowsOneNewAttempt()
    {
        payments.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(new Payment { OrderId = 1, GatewayPaymentId = "old", Amount = 350m });
        gateway.GetPaymentAsync("old", Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Success(Remote(PaymentStatus.Canceled)));
        gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Success(Remote(PaymentStatus.Pending)));
        (await CreateService().InitiateAsync(1, TestContext.Current.CancellationToken)).IsSuccess.Should().BeTrue();
        await gateway.Received(1).CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }
}
