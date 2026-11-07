using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using NSubstitute;

namespace EcoElement.Tests.Services;

public sealed class OrderDeliveryTests
{
    private readonly IOrderRepository _orders = Substitute.For<IOrderRepository>();
    private readonly ICdekCheckout _cdek = Substitute.For<ICdekCheckout>();
    private readonly IYandexCheckout _yandex = Substitute.For<IYandexCheckout>();
    private readonly IPaymentRepository _payments = Substitute.For<IPaymentRepository>();
    private readonly OrderService _service;
    private readonly IBonusRepository _bonuses = Substitute.For<IBonusRepository>();
    private static CdekSelectionDto Selection => new() { TariffCode = 136, DeliveryMode = 4, CityCode = 44, PointCode = "MSK1" };
    private static OrderDelivery Delivery => new()
    {
        TariffCode = 136, DeliveryMode = 4, CityCode = 44, PointCode = "MSK1", Address = "Проверенный адрес ПВЗ",
        ShipmentPoint = "MSK600", Cost = 350m, WeightGrams = 1000, LengthCm = 10, WidthCm = 10, HeightCm = 10,
    };

    public OrderDeliveryTests()
    {
        var products = Substitute.For<IProductRepository>();
        var users = Substitute.For<IUserRepository>();
        var transaction = Substitute.For<IUnitOfWork>();
        transaction.ExecuteInTransactionAsync(Arg.Any<Func<CancellationToken, Task<Result<OrderDto>>>>(), Arg.Any<CancellationToken>())
            .Returns(call => call.ArgAt<Func<CancellationToken, Task<Result<OrderDto>>>>(0)(call.ArgAt<CancellationToken>(1)));
        transaction.ExecuteInTransactionAsync(Arg.Any<Func<CancellationToken, Task<Result<bool>>>>(), Arg.Any<CancellationToken>())
            .Returns(call => call.ArgAt<Func<CancellationToken, Task<Result<bool>>>>(0)(call.ArgAt<CancellationToken>(1)));
        products.GetAllIncludingUnavailableAsync(Arg.Any<CancellationToken>()).Returns(new List<Product>
        {
            new() { Id = 1, Name = "Товар", Slug = "test", Description = "Тест", Price = 500m, IsAvailable = true },
        });
        users.GetByIdAsync(42, Arg.Any<CancellationToken>()).Returns(new User { Id = 42, FirstName = "Иван", LastName = "Тестов", Email = "test@example.com", PasswordHash = "hash" });
        _orders.AddAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>()).Returns(call => { var order = call.Arg<Order>(); order.Id = 10; return order; });
        _payments.GetLatestByOrderIdsAsync(Arg.Any<IReadOnlyCollection<int>>(), Arg.Any<CancellationToken>()).Returns(new Dictionary<int, Payment>());
        _cdek.ValidateAsync(Arg.Any<CdekSelectionDto>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>()).Returns(Result<OrderDelivery>.Success(Delivery));
        _yandex.ValidateAsync(Arg.Any<YandexSelectionDto>(), Arg.Any<decimal>(), Arg.Any<CancellationToken>()).Returns(Result<decimal>.Success(350m));
        _service = new OrderService(_orders, products, users, _payments, new BonusService(_bonuses, users), transaction,
            cdekCheckout: _cdek, yandexCheckout: _yandex);
    }

    private static CreateGuestOrderDto Guest(string? provider = "cdek", CdekSelectionDto? selection = null) => new()
    {
        Name = "Иван Тестов", Phone = "8 (999) 123-45-67", ShippingAddress = "СДЭК, Москва",
        AgreeOffer = true, AgreePersonalData = true, Items = [new() { ProductId = 1, Quantity = 2 }],
        DeliveryProvider = provider, Cdek = selection, DeliveryCost = 350m,
    };

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Checkout_PersistsVerifiedDeliveryForGuestAndAccount(bool guest)
    {
        var ct = TestContext.Current.CancellationToken;
        var result = guest ? await _service.CreateGuestAsync(Guest(selection: Selection), ct)
            : await _service.CreateAsync(42, new CreateOrderDto
            {
                Phone = "+7 999 123-45-67", ShippingAddress = "СДЭК, Москва", AgreeOffer = true, AgreePersonalData = true,
                Items = [new() { ProductId = 1, Quantity = 2 }], DeliveryProvider = "cdek", Cdek = Selection, DeliveryCost = 350m,
            }, ct);

        result.IsSuccess.Should().BeTrue();
        result.Value!.TotalAmount.Should().Be(1350m);
        await _bonuses.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), ct);
        result.Value.Delivery!.Address.Should().Be("Проверенный адрес ПВЗ");
        result.Value.ShippingAddress.Should().Be("ПВЗ СДЭК MSK1: Проверенный адрес ПВЗ");
        await _orders.Received(1).AddAsync(Arg.Is<Order>(o => o.Phone == "+79991234567" && o.Delivery != null
            && o.Delivery.RecipientName == "Иван Тестов"
            && o.Delivery.WeightGrams == 1000 && o.Delivery.ShipmentPoint == "MSK600" && o.Delivery.Status == "awaiting_payment"), ct);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Checkout_ChangedTotalIsRejectedBeforeSaving(bool guest)
    {
        var ct = TestContext.Current.CancellationToken;
        var result = guest ? await _service.CreateGuestAsync(Guest(selection: Selection) with { ExpectedTotalAmount = 1250m }, ct)
            : await _service.CreateAsync(42, new CreateOrderDto
            {
                Phone = "+79991234567", ShippingAddress = "Москва", AgreeOffer = true, AgreePersonalData = true,
                Items = [new() { ProductId = 1, Quantity = 2 }], DeliveryProvider = "cdek", Cdek = Selection,
                DeliveryCost = 350m, ExpectedTotalAmount = 1250m,
            }, ct);
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("Сумма заказа изменилась");
        await _orders.DidNotReceive().AddAsync(Arg.Any<Order>(), ct);
        await _bonuses.DidNotReceive().TrySpendBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), ct);
    }

    [Theory]
    [InlineData(EcoElement.Domain.Enums.PaymentStatus.Pending)]
    [InlineData(EcoElement.Domain.Enums.PaymentStatus.WaitingForCapture)]
    public async Task Cancel_ActivePaymentCannotReleaseReservedBonus(EcoElement.Domain.Enums.PaymentStatus status)
    {
        var ct = TestContext.Current.CancellationToken;
        _orders.GetByIdAsync(10, ct).Returns(new Order { Id = 10, UserId = 42 });
        _payments.GetByOrderIdAsync(10, ct).Returns(new Payment { OrderId = 10, Status = status });
        var result = await _service.UpdateStatusAsync(10, EcoElement.Domain.Enums.OrderStatus.Cancelled, ct);
        result.IsSuccess.Should().BeFalse();
        await _orders.DidNotReceive().UpdateAsync(Arg.Any<Order>(), ct);
        await _bonuses.DidNotReceive().AdjustUserBalanceAsync(Arg.Any<int>(), Arg.Any<decimal>(), ct);
    }

    [Fact]
    public async Task AccountCheckout_SnapshotsRecipientEnteredInForm()
    {
        var ct = TestContext.Current.CancellationToken;
        var result = await _service.CreateAsync(42, new CreateOrderDto
        {
            RecipientName = "  Анна Получатель  ", Phone = "+79991234567", ShippingAddress = "Произвольный адрес клиента",
            AgreeOffer = true, AgreePersonalData = true, Items = [new() { ProductId = 1, Quantity = 1 }],
            DeliveryProvider = "cdek", Cdek = Selection, DeliveryCost = 350m,
        }, ct);

        result.IsSuccess.Should().BeTrue();
        result.Value!.ShippingAddress.Should().Be("ПВЗ СДЭК MSK1: Проверенный адрес ПВЗ");
        result.Value.Delivery!.RecipientName.Should().Be("Анна Получатель");
        await _orders.Received(1).AddAsync(Arg.Is<Order>(o => o.Delivery != null
            && o.Delivery.RecipientName == "Анна Получатель"), ct);
    }

    [Theory]
    [InlineData(null, false)]
    [InlineData("cdek", false)]
    [InlineData("boxberry", true)]
    public async Task Checkout_IncompleteOrMismatchedSelection_DoesNotSave(string? provider, bool selection)
    {
        var ct = TestContext.Current.CancellationToken;
        var result = await _service.CreateGuestAsync(Guest(provider, selection ? Selection : null), ct);
        result.IsSuccess.Should().BeFalse();
        await _orders.DidNotReceive().AddAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Checkout_RequoteFails_DoesNotSaveOrCharge()
    {
        var ct = TestContext.Current.CancellationToken;
        _cdek.ValidateAsync(Arg.Any<CdekSelectionDto>(), 350m, ct).Returns(Result<OrderDelivery>.Failure("Пересчитайте доставку"));
        var result = await _service.CreateGuestAsync(Guest(selection: Selection), ct);
        result.IsSuccess.Should().BeFalse();
        await _orders.DidNotReceive().AddAsync(Arg.Any<Order>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Checkout_YandexUsesCostVerifiedByServer(bool guest)
    {
        var ct = TestContext.Current.CancellationToken;
        var selection = new YandexSelectionDto { City = "Москва", Address = "Тверская, 1", TaxiClass = "courier" };
        var result = guest
            ? await _service.CreateGuestAsync(Guest("yandex") with { Yandex = selection, ShippingAddress = "Москва, Тверская, 1" }, ct)
            : await _service.CreateAsync(42, new CreateOrderDto
            {
                RecipientName = "Иван Тестов", Phone = "+79991234567",
                ShippingAddress = "Москва, Тверская, 1", AgreeOffer = true, AgreePersonalData = true,
                Items = [new() { ProductId = 1, Quantity = 2 }], DeliveryProvider = "yandex",
                Yandex = selection, DeliveryCost = 350m,
            }, ct);

        result.IsSuccess.Should().BeTrue();
        result.Value!.TotalAmount.Should().Be(1350m);
        result.Value.DeliveryCost.Should().Be(350m);
        result.Value.Delivery.Should().BeNull();
        await _yandex.Received(1).ValidateAsync(selection, 350m, ct);
    }

    [Fact]
    public async Task Checkout_YandexRequoteFails_DoesNotSave()
    {
        var ct = TestContext.Current.CancellationToken;
        var selection = new YandexSelectionDto { City = "Москва", Address = "Тверская, 1", TaxiClass = "courier" };
        _yandex.ValidateAsync(selection, 350m, ct).Returns(Result<decimal>.Failure("Пересчитайте доставку Яндекса"));

        var result = await _service.CreateGuestAsync(Guest("yandex") with { Yandex = selection }, ct);

        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("Яндекса");
        await _orders.DidNotReceive().AddAsync(Arg.Any<Order>(), ct);
    }

    [Fact]
    public async Task Listing_ExposesTrackingAndDelivery_ButErrorOnlyToAdmin()
    {
        var ct = TestContext.Current.CancellationToken;
        var delivery = Delivery;
        delivery.Status = "needs_attention";
        delivery.TrackingNumber = "123456789";
        delivery.LastError = "Проверьте отправление";
        var order = new Order { Id = 10, Delivery = delivery };
        _orders.GetByUserIdAsync(42, ct).Returns(new List<Order> { order });
        _orders.GetByIdAsync(10, ct).Returns(order);
        var customer = await _service.GetByUserAsync(42, ct);
        var admin = await _service.GetByIdAsync(10, ct);
        customer.Value!.Single().Delivery!.TrackingNumber.Should().Be("123456789");
        customer.Value.Single().Delivery!.Error.Should().BeNull();
        admin.Value!.Delivery!.Error.Should().Be("Проверьте отправление");
    }
}
