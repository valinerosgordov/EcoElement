using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class PaymentServiceTests
{
    private readonly IOrderRepository _orderRepo = Substitute.For<IOrderRepository>();
    private readonly IPaymentRepository _paymentRepo = Substitute.For<IPaymentRepository>();
    private readonly IProductRepository _productRepo = Substitute.For<IProductRepository>();
    private readonly IPaymentGateway _gateway = Substitute.For<IPaymentGateway>();
    private readonly IUnitOfWork _unitOfWork = Substitute.For<IUnitOfWork>();
    private readonly PaymentService _sut;
    private readonly IBonusRepository _bonuses = Substitute.For<IBonusRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();

    public PaymentServiceTests()
    {
        // Execute the wrapped operation directly — the transaction boundary is not under test here.
        _unitOfWork.ExecuteInTransactionAsync(
                Arg.Any<Func<CancellationToken, Task<Result<bool>>>>(),
                Arg.Any<CancellationToken>())
            .Returns(call => call.ArgAt<Func<CancellationToken, Task<Result<bool>>>>(0)(CancellationToken.None));

        _productRepo.GetAllIncludingUnavailableAsync(Arg.Any<CancellationToken>())
            .Returns(new List<Product>());
        _paymentRepo.GetOrAddAttemptAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>())
            .Returns(call => call.Arg<Payment>());

        _bonuses.GetByOrderAsync(Arg.Any<int>(), Arg.Any<CancellationToken>()).Returns(new List<BonusTransaction>());
        _sut = new PaymentService(_orderRepo, _paymentRepo, _productRepo, _gateway, _unitOfWork,
            Substitute.For<ILogger<PaymentService>>(), new BonusService(_bonuses, _users));
    }

    [Fact]
    public async Task SuccessfulNotification_AwardsPaidGoodsBonusesOnce_ExcludingDelivery()
    {
        var order = new Order { Id = 1, UserId = 7, TotalAmount = 1500m, DeliveryCost = 300m };
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Amount = 1500m };
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _users.GetByIdAsync(7, Arg.Any<CancellationToken>()).Returns(Build.User());
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Success(GatewayPayment()));
        await _sut.HandleNotificationAsync("gtw-1", TestContext.Current.CancellationToken);
        await _sut.HandleNotificationAsync("gtw-1", TestContext.Current.CancellationToken);
        await _bonuses.Received(1).AdjustUserBalanceAsync(7, 60m, Arg.Any<CancellationToken>());
        order.BonusEarned.Should().Be(60m);
    }

    [Fact]
    public async Task Notification_WithStaleOrder_DoesNotReopenCancellation()
    {
        var order = new Order { Id = 1, UserId = 7, TotalAmount = 1500m };
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Amount = 1500m };
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _orderRepo.When(repo => repo.ReloadAsync(order, Arg.Any<CancellationToken>()))
            .Do(_ => order.Status = OrderStatus.Cancelled);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(Result<GatewayPayment>.Success(GatewayPayment()));
        (await _sut.HandleNotificationAsync("gtw-1", TestContext.Current.CancellationToken)).Should().BeTrue();
        order.Status.Should().Be(OrderStatus.Cancelled);
        await _bonuses.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>());
    }

    private static Order PendingOrder(int id = 1, decimal total = 1500m) => new()
    {
        Id = id,
        Status = OrderStatus.Pending,
        TotalAmount = total,
    };

    private static GatewayPayment GatewayPayment(
        string id = "gtw-1",
        PaymentStatus status = PaymentStatus.Succeeded,
        decimal amount = 1500m,
        int? metadataOrderId = 1) => new()
    {
        Id = id,
        Status = status,
        Amount = amount,
        ConfirmationUrl = "https://yookassa.ru/checkout/pay/abc",
        MetadataOrderId = metadataOrderId,
    };

    [Fact]
    public async Task InitiateAsync_GatewayNotConfigured_Fails()
    {
        _gateway.IsEnabled.Returns(false);

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeFalse();
        await _gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task InitiateAsync_OrderMissing_Fails()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(42, Arg.Any<CancellationToken>()).Returns((Order?)null);

        var result = await _sut.InitiateAsync(42);

        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task InitiateAsync_OrderNotPending_Fails()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>())
            .Returns(new Order { Id = 1, Status = OrderStatus.Shipped });

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task InitiateAsync_AlreadySucceeded_FailsWithoutGatewayCall()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(PendingOrder());
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>())
            .Returns(new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Succeeded });

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeFalse();
        await _gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task InitiateAsync_OpenPayment_ReusesConfirmationUrl()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(PendingOrder());
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>())
            .Returns(new Payment
            {
                OrderId = 1,
                GatewayPaymentId = "gtw-1",
                Status = PaymentStatus.Pending,
                ConfirmationUrl = "https://yookassa.ru/checkout/pay/existing",
            });
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending)));

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeTrue();
        result.Value!.ConfirmationUrl.Should().Be("https://yookassa.ru/checkout/pay/existing");
        await _gateway.DidNotReceive().CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>());
        await _paymentRepo.DidNotReceive().AddAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task InitiateAsync_NoPayment_CreatesOneWithOrderAmount()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(PendingOrder(total: 2345.50m));
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns((Payment?)null);
        _gateway.CreatePaymentAsync(
                Arg.Is<GatewayPaymentRequest>(r => r.OrderId == 1 && r.Amount == 2345.50m),
                Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending, amount: 2345.50m)));

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeTrue();
        result.Value!.ConfirmationUrl.Should().Be("https://yookassa.ru/checkout/pay/abc");
        await _paymentRepo.Received(1).UpdateAsync(
            Arg.Is<Payment>(p =>
                p.OrderId == 1
                && p.GatewayPaymentId == "gtw-1"
                && p.Status == PaymentStatus.Pending
                && p.Amount == 2345.50m
                && p.ConfirmationUrl == "https://yookassa.ru/checkout/pay/abc"),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task InitiateAsync_GatewayCreateFails_PreservesAttemptForSafeRetry()
    {
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(PendingOrder());
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns((Payment?)null);
        _gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Failure("boom"));

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeFalse();
        await _paymentRepo.Received(1).GetOrAddAttemptAsync(
            Arg.Is<Payment>(p => p.RequestJson != null && p.IdempotenceKey != null), Arg.Any<CancellationToken>());
        await _paymentRepo.DidNotReceive().UpdateAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task InitiateAsync_ReceiptLines_SumUpToPaymentAmountExactly()
    {
        // 3×100 + 2×50 = 400, bonus discount 100 → payable 300.00.
        var order = new Order
        {
            Id = 1,
            Status = OrderStatus.Pending,
            TotalAmount = 300m,
            BonusUsed = 100m,
            Phone = "+79990000000",
            Items =
            [
                new OrderItem { ProductId = 10, Quantity = 3, UnitPrice = 100m },
                new OrderItem { ProductId = 20, Quantity = 2, UnitPrice = 50m },
            ],
        };
        GatewayPaymentRequest? captured = null;
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns((Payment?)null);
        _gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                captured = call.Arg<GatewayPaymentRequest>();
                return Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending, amount: order.TotalAmount));
            });

        var result = await _sut.InitiateAsync(1);

        result.IsSuccess.Should().BeTrue();
        captured.Should().NotBeNull();
        captured!.CustomerPhone.Should().Be("+79990000000");
        captured.ReceiptLines.Should().NotBeNullOrEmpty();
        Math.Round(captured.ReceiptLines.Sum(l => l.Quantity * l.UnitAmount), 2)
            .Should().Be(order.TotalAmount);
    }

    [Fact]
    public async Task InitiateAsync_ReceiptLines_ExactWhenUnitPriceDoesNotDivide()
    {
        // A one-kopeck discount on three units requires a split receipt line.
        var order = new Order
        {
            Id = 1,
            Status = OrderStatus.Pending,
            TotalAmount = 29.99m,
            BonusUsed = 0.01m,
            Items = [new OrderItem { ProductId = 10, Quantity = 3, UnitPrice = 10m }],
        };
        GatewayPaymentRequest? captured = null;
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns((Payment?)null);
        _gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                captured = call.Arg<GatewayPaymentRequest>();
                return Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending, amount: order.TotalAmount));
            });

        await _sut.InitiateAsync(1);

        captured!.ReceiptLines.Should().NotBeNullOrEmpty();
        Math.Round(captured.ReceiptLines.Sum(l => l.Quantity * l.UnitAmount), 2)
            .Should().Be(order.TotalAmount);
    }

    [Fact]
    public async Task InitiateAsync_PromoBonusAndDelivery_ReceiptMatchesTotalWithoutChangingShipping()
    {
        var ct = TestContext.Current.CancellationToken;
        var order = new Order
        {
            Id = 1, Status = OrderStatus.Pending, TotalAmount = 549.99m,
            DiscountAmount = 50.01m, BonusUsed = 30m, DeliveryCost = 330m,
            Items = [new OrderItem { ProductId = 10, Quantity = 3, UnitPrice = 100m }],
        };
        GatewayPaymentRequest? captured = null;
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                captured = call.Arg<GatewayPaymentRequest>();
                return Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending, amount: order.TotalAmount));
            });

        var result = await _sut.InitiateAsync(1, ct);

        result.IsSuccess.Should().BeTrue();
        captured!.ReceiptLines.Sum(x => x.Quantity * x.UnitAmount).Should().Be(order.TotalAmount);
        captured.ReceiptLines.Single(x => x.Description == "Доставка").UnitAmount.Should().Be(330m);
        captured.ReceiptLines.Where(x => x.Description != "Доставка").Sum(x => x.Quantity).Should().Be(3);
    }

    [Fact]
    public async Task InitiateAsync_AlmostFullDiscount_KeepsReceiptNonnegativeAndShippingExact()
    {
        var ct = TestContext.Current.CancellationToken;
        var order = new Order
        {
            Id = 1, Status = OrderStatus.Pending, TotalAmount = 200.01m,
            DiscountAmount = 2.99m, DeliveryCost = 200m,
            Items = [
                new() { ProductId = 10, Quantity = 1, UnitPrice = 1m },
                new() { ProductId = 11, Quantity = 1, UnitPrice = 1m },
                new() { ProductId = 12, Quantity = 1, UnitPrice = 1m },
            ],
        };
        GatewayPaymentRequest? captured = null;
        _gateway.IsEnabled.Returns(true);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.CreatePaymentAsync(Arg.Any<GatewayPaymentRequest>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                captured = call.Arg<GatewayPaymentRequest>();
                return Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Pending, amount: order.TotalAmount));
            });

        var result = await _sut.InitiateAsync(1, ct);

        result.IsSuccess.Should().BeTrue();
        captured!.ReceiptLines.Should().OnlyContain(x => x.UnitAmount >= 0 && x.Quantity > 0);
        captured.ReceiptLines.Sum(x => x.Quantity * x.UnitAmount).Should().Be(order.TotalAmount);
        captured.ReceiptLines.Single(x => x.Description == "Доставка").UnitAmount.Should().Be(200m);
        captured.ReceiptLines.Where(x => x.Description != "Доставка").Sum(x => x.Quantity).Should().Be(3);
    }

    [Fact]
    public async Task HandleNotificationAsync_Succeeded_MarksPaidAndConfirmsOrder()
    {
        var order = PendingOrder();
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Pending, Amount = 1500m };
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment()));

        await _sut.HandleNotificationAsync("gtw-1");

        payment.Status.Should().Be(PaymentStatus.Succeeded);
        payment.PaidAt.Should().NotBeNull();
        order.Status.Should().Be(OrderStatus.Confirmed);
        await _paymentRepo.Received(1).UpdateAsync(payment, Arg.Any<CancellationToken>());
        await _orderRepo.Received(1).UpdateAsync(order, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleNotificationAsync_AlreadyTerminal_IsIdempotentNoOp()
    {
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Succeeded });

        await _sut.HandleNotificationAsync("gtw-1");

        await _gateway.DidNotReceive().GetPaymentAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
        await _paymentRepo.DidNotReceive().UpdateAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleNotificationAsync_UnknownGatewayPayment_DoesNothing()
    {
        _paymentRepo.GetByGatewayPaymentIdAsync("unknown", Arg.Any<CancellationToken>()).Returns((Payment?)null);

        await _sut.HandleNotificationAsync("unknown");

        await _orderRepo.DidNotReceive().GetByIdAsync(Arg.Any<int>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleNotificationAsync_AmountMismatch_DoesNotConfirm()
    {
        var order = PendingOrder();
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Pending, Amount = 1500m };
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment(amount: 10m)));

        await _sut.HandleNotificationAsync("gtw-1");

        payment.Status.Should().Be(PaymentStatus.Pending);
        order.Status.Should().Be(OrderStatus.Pending);
        await _paymentRepo.DidNotReceive().UpdateAsync(Arg.Any<Payment>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleNotificationAsync_MetadataPointsToOtherOrder_DoesNotConfirm()
    {
        var order = PendingOrder();
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Pending, Amount = 1500m };
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment(metadataOrderId: 99)));

        await _sut.HandleNotificationAsync("gtw-1");

        payment.Status.Should().Be(PaymentStatus.Pending);
        order.Status.Should().Be(OrderStatus.Pending);
    }

    [Fact]
    public async Task HandleNotificationAsync_Canceled_KeepsOrderPending()
    {
        var order = PendingOrder();
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Pending, Amount = 1500m };
        _paymentRepo.GetByGatewayPaymentIdAsync("gtw-1", Arg.Any<CancellationToken>()).Returns(payment);
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment(status: PaymentStatus.Canceled)));

        await _sut.HandleNotificationAsync("gtw-1");

        payment.Status.Should().Be(PaymentStatus.Canceled);
        order.Status.Should().Be(OrderStatus.Pending);
        await _orderRepo.DidNotReceive().UpdateAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GetOrderStatusAsync_NoPayment_ReturnsNone()
    {
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(PendingOrder());
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns((Payment?)null);

        var result = await _sut.GetOrderStatusAsync(1);

        result.IsSuccess.Should().BeTrue();
        result.Value!.PaymentStatus.Should().Be("none");
        result.Value.OrderStatus.Should().Be("Pending");
    }

    [Fact]
    public async Task GetOrderStatusAsync_SyncsSucceededPayment()
    {
        var order = PendingOrder();
        var payment = new Payment { OrderId = 1, GatewayPaymentId = "gtw-1", Status = PaymentStatus.Pending, Amount = 1500m };
        _orderRepo.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(order);
        _paymentRepo.GetByOrderIdAsync(1, Arg.Any<CancellationToken>()).Returns(payment);
        _gateway.GetPaymentAsync("gtw-1", Arg.Any<CancellationToken>())
            .Returns(Result<GatewayPayment>.Success(GatewayPayment()));

        var result = await _sut.GetOrderStatusAsync(1);

        result.IsSuccess.Should().BeTrue();
        result.Value!.PaymentStatus.Should().Be("succeeded");
        result.Value.OrderStatus.Should().Be("Confirmed");
        result.Value.ConfirmationUrl.Should().BeNull();
    }
}
