using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;

namespace EcoElement.Application.Services;

public sealed class OrderService(
    IOrderRepository orderRepository,
    IProductRepository productRepository,
    IUserRepository userRepository,
    IPaymentRepository paymentRepository,
    BonusService bonusService,
    IUnitOfWork unitOfWork,
    PromoCodeService? promoCodeService = null,
    ICdekCheckout? cdekCheckout = null,
    IYandexCheckout? yandexCheckout = null)
{
    public async Task<Result<OrderDto>> CreateAsync(int userId, CreateOrderDto dto, CancellationToken ct = default)
    {
        if (dto.Items.Count == 0)
            return Result<OrderDto>.Failure("Корзина пуста");

        if (dto.Items.Any(i => i.Quantity <= 0))
            return Result<OrderDto>.Failure("Количество должно быть больше 0");

        if (dto.Items.Count > 50)
            return Result<OrderDto>.Failure("Слишком много позиций в заказе");

        if (!dto.AgreePersonalData || !dto.AgreeOffer)
            return Result<OrderDto>.Failure("Необходимо согласие на обработку персональных данных и принятие оферты");

        var paymentToken = OrderPaymentToken.Create();
        var order = new Order
        {
            UserId = userId,
            PaymentAccessTokenHash = OrderPaymentToken.Hash(paymentToken),
            ShippingAddress = dto.ShippingAddress,
            Phone = dto.Phone,
            Comment = dto.Comment,
            InformationSource = dto.InformationSource,
            PaymentMethod = ParsePaymentMethod(dto.PaymentMethod),
            AgreePersonalData = dto.AgreePersonalData,
            AgreeOffer = dto.AgreeOffer,
            ConsentGivenAt = DateTime.UtcNow,
        };

        decimal subtotal = 0;
        decimal promoEligibleSubtotal = 0;
        decimal packagingCost = 0;

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);

        foreach (var item in dto.Items)
        {
            if (!productMap.TryGetValue(item.ProductId, out var product))
                return Result<OrderDto>.Failure($"Продукт с ID {item.ProductId} не найден");

            if (!product.IsAvailable)
                return Result<OrderDto>.Failure($"Продукт «{product.Name}» недоступен");

            var unitPrice = product.SellingPrice ?? 0;
            packagingCost = Math.Max(packagingCost, Math.Max(0m, product.PackagePrice ?? 0m));
            subtotal += unitPrice * item.Quantity;
            if (product.Category != ProductCategory.Promotions)
                promoEligibleSubtotal += unitPrice * item.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
            });
        }
        order.PackagingCost = packagingCost;

        var delivery = await ValidateDeliveryAsync(dto.DeliveryProvider, dto.Cdek, dto.Yandex, dto.DeliveryCost, order, dto.RecipientName, ct);
        if (!delivery.IsSuccess)
            return Result<OrderDto>.Failure(delivery.Error!);
        order.Delivery = delivery.Value!.Details;
        var deliveryCost = delivery.Value.Cost ?? Math.Max(0, dto.DeliveryCost);
        PromoCodeValidation? promo = null;
        if (!string.IsNullOrWhiteSpace(dto.PromoCode))
        {
            if (promoCodeService is null)
                return Result<OrderDto>.Failure("Промокоды временно недоступны");
            var promoResult = await promoCodeService.ValidateAsync(dto.PromoCode, subtotal, promoEligibleSubtotal, ct);
            if (!promoResult.IsSuccess || promoResult.Value is not { } validatedPromo)
                return Result<OrderDto>.Failure(promoResult.Error ?? "Промокод недоступен");
            promo = validatedPromo;
            order.PromoCode = promo.PromoCode.Code;
            order.DiscountAmount = promo.DiscountAmount;
        }

        if (dto.ExpectedTotalAmount is decimal expected &&
            Math.Round(expected, 2) != Math.Round(subtotal + packagingCost + deliveryCost - order.DiscountAmount - Math.Max(0, dto.BonusToSpend), 2))
            return Result<OrderDto>.Failure("Сумма заказа изменилась. Обновите корзину и проверьте итог перед оплатой.");

        // Persist the order and reserve spent bonuses in one transaction.
        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            if (promo is not null && !await promoCodeService!.TryReserveUsageAsync(promo.PromoCode, token))
                return Result<OrderDto>.Failure("Промокод изменился или больше недоступен. Обновите корзину и проверьте итог.");

            order.DeliveryCost = deliveryCost;
            order.TotalAmount = subtotal + packagingCost + deliveryCost - order.DiscountAmount;
            var created = await orderRepository.AddAsync(order, token);

            decimal bonusUsed = 0;
            if (dto.BonusToSpend > 0)
            {
                // Bonus spend is capped at a share of the goods subtotal (not delivery).
                var spendResult = await bonusService.SpendAsync(userId, dto.BonusToSpend, created.Id, subtotal - created.DiscountAmount, token);
                if (!spendResult.IsSuccess)
                    return Result<OrderDto>.Failure(spendResult.Error ?? "Ошибка списания бонусов");

                bonusUsed = dto.BonusToSpend;
                created.BonusUsed = bonusUsed;
                created.TotalAmount = subtotal + packagingCost + deliveryCost - created.DiscountAmount - bonusUsed;
            }

            // Bonuses are awarded only when the gateway confirms successful payment.
            await orderRepository.UpdateAsync(created, token);

            return Result<OrderDto>.Success(MapToDto(created, productMap) with { PaymentAccessToken = paymentToken });
        }, ct);
    }

    public async Task<Result<OrderDto>> CreateGuestAsync(CreateGuestOrderDto dto, CancellationToken ct = default)
    {
        if (dto.Items.Count == 0)
            return Result<OrderDto>.Failure("Корзина пуста");

        if (dto.Items.Any(i => i.Quantity <= 0))
            return Result<OrderDto>.Failure("Количество должно быть больше 0");

        if (dto.Items.Count > 50)
            return Result<OrderDto>.Failure("Слишком много позиций в заказе");

        if (!dto.AgreePersonalData || !dto.AgreeOffer)
            return Result<OrderDto>.Failure("Необходимо согласие на обработку персональных данных и принятие оферты");

        var paymentToken = OrderPaymentToken.Create();
        var order = new Order
        {
            UserId = null,
            PaymentAccessTokenHash = OrderPaymentToken.Hash(paymentToken),
            ShippingAddress = dto.ShippingAddress,
            Phone = dto.Phone,
            Comment = dto.Comment,
            InformationSource = dto.InformationSource,
            GuestName = dto.Name,
            GuestEmail = dto.Email,
            PaymentMethod = ParsePaymentMethod(dto.PaymentMethod),
            AgreePersonalData = dto.AgreePersonalData,
            AgreeOffer = dto.AgreeOffer,
            ConsentGivenAt = DateTime.UtcNow,
        };

        decimal total = 0;
        decimal promoEligibleSubtotal = 0;
        decimal packagingCost = 0;

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);

        foreach (var item in dto.Items)
        {
            if (!productMap.TryGetValue(item.ProductId, out var product))
                return Result<OrderDto>.Failure($"Продукт с ID {item.ProductId} не найден");

            if (!product.IsAvailable)
                return Result<OrderDto>.Failure($"Продукт «{product.Name}» недоступен");

            var unitPrice = product.SellingPrice ?? 0;
            packagingCost = Math.Max(packagingCost, Math.Max(0m, product.PackagePrice ?? 0m));
            total += unitPrice * item.Quantity;
            if (product.Category != ProductCategory.Promotions)
                promoEligibleSubtotal += unitPrice * item.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
            });
        }
        order.PackagingCost = packagingCost;

        var delivery = await ValidateDeliveryAsync(dto.DeliveryProvider, dto.Cdek, dto.Yandex, dto.DeliveryCost, order, dto.Name, ct);
        if (!delivery.IsSuccess)
            return Result<OrderDto>.Failure(delivery.Error!);
        order.Delivery = delivery.Value!.Details;
        var deliveryCost = delivery.Value.Cost ?? Math.Max(0, dto.DeliveryCost);
        PromoCodeValidation? promo = null;
        if (!string.IsNullOrWhiteSpace(dto.PromoCode))
        {
            if (promoCodeService is null)
                return Result<OrderDto>.Failure("Промокоды временно недоступны");
            var promoResult = await promoCodeService.ValidateAsync(dto.PromoCode, total, promoEligibleSubtotal, ct);
            if (!promoResult.IsSuccess || promoResult.Value is not { } validatedPromo)
                return Result<OrderDto>.Failure(promoResult.Error ?? "Промокод недоступен");
            promo = validatedPromo;
            order.PromoCode = promo.PromoCode.Code;
            order.DiscountAmount = promo.DiscountAmount;
        }
        order.DeliveryCost = deliveryCost;
        order.TotalAmount = total + packagingCost + deliveryCost - order.DiscountAmount;

        if (dto.ExpectedTotalAmount is decimal expected && Math.Round(expected, 2) != Math.Round(order.TotalAmount, 2))
            return Result<OrderDto>.Failure("Сумма заказа изменилась. Обновите корзину и проверьте итог перед оплатой.");

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            if (promo is not null && !await promoCodeService!.TryReserveUsageAsync(promo.PromoCode, token))
                return Result<OrderDto>.Failure("Промокод изменился или больше недоступен. Обновите корзину и проверьте итог.");

            var created = await orderRepository.AddAsync(order, token);
            return Result<OrderDto>.Success(MapToDto(created, productMap) with { PaymentAccessToken = paymentToken });
        }, ct);
    }

    public async Task<Result<List<OrderDto>>> GetByUserAsync(int userId, CancellationToken ct = default)
    {
        var orders = await orderRepository.GetByUserIdAsync(userId, ct);
        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);

        var dtos = new List<OrderDto>(orders.Count);
        foreach (var order in orders)
            dtos.Add(MapToDto(order, productMap));

        return Result<List<OrderDto>>.Success(dtos);
    }

    public async Task<Result<List<AdminOrderDto>>> GetAllAsync(OrderStatus? status = null, DateTime? fromUtc = null, DateTime? toUtcExclusive = null, CancellationToken ct = default)
    {
        var orders = await orderRepository.GetAllAsync(status, fromUtc, toUtcExclusive, ct);
        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);
        var payments = await paymentRepository.GetLatestByOrderIdsAsync([.. orders.Select(o => o.Id)], ct);

        var dtos = new List<AdminOrderDto>(orders.Count);
        foreach (var order in orders)
            dtos.Add(MapToAdminDto(order, productMap, payments.GetValueOrDefault(order.Id)));

        return Result<List<AdminOrderDto>>.Success(dtos);
    }

    public async Task<Result<AdminOrderDto>> GetByIdAsync(int orderId, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, ct);
        if (order is null)
            return Result<AdminOrderDto>.Failure("Заказ не найден");

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);
        var payments = await paymentRepository.GetLatestByOrderIdsAsync([order.Id], ct);
        return Result<AdminOrderDto>.Success(MapToAdminDto(order, productMap, payments.GetValueOrDefault(order.Id)));
    }

    public async Task<Result<AdminOrderDto>> UpdateStatusAsync(int orderId, OrderStatus status, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, ct);
        if (order is null)
            return Result<AdminOrderDto>.Failure("Заказ не найден");

        var updated = await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            await orderRepository.ReloadAsync(order, token);
            if (order.Status == OrderStatus.Cancelled && status != OrderStatus.Cancelled)
                return Result<bool>.Failure("Отменённый заказ нельзя открыть повторно. Создайте новый заказ.");
            if (status == OrderStatus.Cancelled)
            {
                var payment = await paymentRepository.GetByOrderIdAsync(orderId, token);
                if (payment is not null) await paymentRepository.ReloadAsync(payment, token);
                if (payment is { Status: PaymentStatus.Pending or PaymentStatus.WaitingForCapture })
                    return Result<bool>.Failure("Сначала завершите или отмените платёж и обновите его статус — оплата ещё может поступить.");
                if (order.UserId is int userId)
                    await bonusService.RefundCancelledOrderAsync(userId, order.Id, token);
            }
            order.Status = status;
            order.UpdatedAt = DateTime.UtcNow;
            await orderRepository.UpdateAsync(order, token);
            return Result<bool>.Success(true);
        }, ct);
        if (!updated.IsSuccess) return Result<AdminOrderDto>.Failure(updated.Error!);

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);
        return Result<AdminOrderDto>.Success(MapToAdminDto(order, productMap));
    }

    public async Task<Result<DashboardDto>> GetDashboardAsync(CancellationToken ct = default)
    {
        var totalOrders = await orderRepository.GetCountAsync(ct: ct);
        var pendingOrders = await orderRepository.GetCountAsync(OrderStatus.Pending, ct);
        var totalRevenue = await orderRepository.GetTotalRevenueAsync(ct);
        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);
        var users = await userRepository.GetAllAsync(ct);
        var recentOrders = await orderRepository.GetAllAsync(ct: ct);

        var recentDtos = new List<AdminOrderDto>();
        foreach (var order in recentOrders.Take(10))
            recentDtos.Add(MapToAdminDto(order, productMap));

        return Result<DashboardDto>.Success(new DashboardDto
        {
            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            TotalRevenue = totalRevenue,
            TotalProducts = products.Count,
            TotalUsers = users.Count,
            RecentOrders = recentDtos,
        });
    }

    private sealed record ValidatedDelivery(OrderDelivery? Details, decimal? Cost);

    private async Task<Result<ValidatedDelivery>> ValidateDeliveryAsync(
        string? provider, CdekSelectionDto? selection, YandexSelectionDto? yandexSelection,
        decimal cost, Order order, string? recipientName, CancellationToken ct)
    {
        var isYandex = string.Equals(provider, "yandex", StringComparison.OrdinalIgnoreCase)
            || string.Equals(provider, "Яндекс", StringComparison.OrdinalIgnoreCase);
        if (isYandex)
        {
            if (yandexSelection is null)
                return Result<ValidatedDelivery>.Failure("Повторно выберите тариф и адрес доставки Яндексом");
            if (yandexCheckout is null)
                return Result<ValidatedDelivery>.Failure("Доставка Яндексом временно недоступна");
            if (!string.IsNullOrWhiteSpace(yandexSelection.PointId))
            {
                var pickup = await yandexCheckout.ValidatePickupAsync(yandexSelection.PointId, cost, ct);
                if (!pickup.IsSuccess || pickup.Value is null)
                    return Result<ValidatedDelivery>.Failure(pickup.Error ?? "Не удалось проверить доставку Яндексом");
                var saved = new OrderDelivery
                {
                    Provider = "yandex", TariffCode = 0, DeliveryMode = 4, PointCode = pickup.Value.PointId,
                    Address = pickup.Value.Address, ShipmentPoint = "yandex", Cost = pickup.Value.Price,
                    RecipientName = recipientName?.Trim(), WeightGrams = 1000, LengthCm = 10, WidthCm = 10, HeightCm = 10,
                };
                order.ShippingAddress = $"ПВЗ Яндекс: {saved.Address}";
                return Result<ValidatedDelivery>.Success(new(saved, saved.Cost));
            }
            var yandexResult = await yandexCheckout.ValidateAsync(yandexSelection, cost, ct);
            if (!yandexResult.IsSuccess)
                return Result<ValidatedDelivery>.Failure(yandexResult.Error ?? "Не удалось проверить доставку Яндексом");
            return Result<ValidatedDelivery>.Success(new(null, yandexResult.Value));
        }

        var isCdek = string.Equals(provider, "cdek", StringComparison.OrdinalIgnoreCase)
            || string.Equals(provider, "СДЭК", StringComparison.OrdinalIgnoreCase);
        var legacyCdek = order.ShippingAddress?.Contains("СДЭК", StringComparison.OrdinalIgnoreCase) == true
            || order.ShippingAddress?.Contains("CDEK", StringComparison.OrdinalIgnoreCase) == true;
        if (!isCdek && selection is null && !legacyCdek)
            return Result<ValidatedDelivery>.Success(new(null, null));
        if (!isCdek || selection is null)
            return Result<ValidatedDelivery>.Failure("Повторно выберите тариф и адрес доставки СДЭК");
        if (cdekCheckout is null)
            return Result<ValidatedDelivery>.Failure("Доставка СДЭК временно недоступна");

        var recipient = recipientName?.Trim() ?? order.GuestName;
        if (recipient is null && order.UserId is { } userId)
        {
            var user = await userRepository.GetByIdAsync(userId, ct);
            recipient = $"{user?.FirstName} {user?.LastName}".Trim();
        }
        if (string.IsNullOrWhiteSpace(recipient))
            return Result<ValidatedDelivery>.Failure("Укажите имя получателя в профиле или данных заказа");
        if (recipient.Length > 255)
            return Result<ValidatedDelivery>.Failure("Имя получателя слишком длинное");
        var phone = new string((order.Phone ?? "").Where(char.IsAsciiDigit).ToArray());
        if (phone.Length != 11 || phone[0] is not ('7' or '8'))
            return Result<ValidatedDelivery>.Failure("Укажите российский номер телефона получателя");
        order.Phone = "+7" + phone[1..];
        if (order.Items.Sum(i => (long)i.Quantity) > 1000)
            return Result<ValidatedDelivery>.Failure("Слишком много товаров для одной посылки СДЭК");

        var result = await cdekCheckout.ValidateAsync(selection, cost, ct);
        if (!result.IsSuccess || result.Value is not { } delivery)
            return Result<ValidatedDelivery>.Failure(result.Error ?? "Не удалось проверить доставку СДЭК");
        delivery.RecipientName = recipient;
        order.ShippingAddress = delivery.DeliveryMode switch
        {
            3 => $"Курьер СДЭК: {delivery.Address}",
            7 => $"Постамат СДЭК {delivery.PointCode}: {delivery.Address}",
            _ => $"ПВЗ СДЭК {delivery.PointCode}: {delivery.Address}",
        };
        return Result<ValidatedDelivery>.Success(new(delivery, delivery.Cost));
    }

    private static OrderDeliveryDto? MapDelivery(OrderDelivery? delivery, bool includeError = false) => delivery is null ? null : new()
    {
        Provider = delivery.Provider == "yandex" ? "Яндекс" : "СДЭК",
        RecipientName = delivery.RecipientName,
        TariffCode = delivery.TariffCode,
        DeliveryMode = delivery.DeliveryMode,
        CityCode = delivery.CityCode,
        PointCode = delivery.PointCode,
        Address = delivery.Address,
        Status = delivery.Status,
        TrackingNumber = delivery.TrackingNumber,
        Error = includeError ? delivery.LastError : null,
    };

    private static PaymentMethod ParsePaymentMethod(string? paymentMethod) => PaymentMethod.Online;

    private static OrderDto MapToDto(Order order, IReadOnlyDictionary<int, Product> productMap)
    {
        var items = new List<OrderItemDto>(order.Items.Count);
        foreach (var item in order.Items)
        {
            productMap.TryGetValue(item.ProductId, out var product);
            items.Add(new OrderItemDto
            {
                ProductId = item.ProductId,
                ProductName = product?.Name ?? "Удалённый продукт",
                ProductSlug = product?.Slug,
                ProductImage = product?.ImageUrls.FirstOrDefault(),
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
            });
        }

        return new OrderDto
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            TotalAmount = order.TotalAmount,
            PackagingCost = order.PackagingCost,
            DeliveryCost = order.DeliveryCost,
            ShippingAddress = order.ShippingAddress,
            Phone = order.Phone,
            Comment = order.Comment,
            InformationSource = order.InformationSource,
            PromoCode = order.PromoCode,
            DiscountAmount = order.DiscountAmount,
            // SQLite preserves UTC ticks but does not retain DateTime.Kind.
            CreatedAt = DateTime.SpecifyKind(order.CreatedAt, DateTimeKind.Utc),
            Delivery = MapDelivery(order.Delivery),
            Items = items,
        };
    }

    // order.User is already eager-loaded by the repository (.Include(o => o.User)), so use it
    // directly instead of a per-order round-trip (was an N+1 over an already-paid Include).
    private static AdminOrderDto MapToAdminDto(Order order, IReadOnlyDictionary<int, Product> productMap, Payment? payment = null)
    {
        var dto = MapToDto(order, productMap);
        User? user = order.User;

        var customerName = user is not null
            ? $"{user.FirstName} {user.LastName}".Trim()
            : order.GuestName ?? "Гость";

        var customerEmail = user?.Email ?? order.GuestEmail ?? "";

        return new AdminOrderDto
        {
            Id = dto.Id,
            Status = dto.Status,
            TotalAmount = dto.TotalAmount,
            PackagingCost = dto.PackagingCost,
            DeliveryCost = dto.DeliveryCost,
            DiscountAmount = dto.DiscountAmount,
            BonusUsed = order.BonusUsed,
            BonusEarned = order.BonusEarned,
            PaymentMethod = order.PaymentMethod.ToString(),
            ShippingAddress = dto.ShippingAddress,
            Phone = dto.Phone,
            Comment = dto.Comment,
            InformationSource = dto.InformationSource,
            PromoCode = dto.PromoCode,
            CreatedAt = dto.CreatedAt,
            CustomerName = customerName,
            CustomerEmail = customerEmail,
            PaymentStatus = payment is null ? null : PaymentStatusNames.ToApiName(payment.Status),
            Delivery = MapDelivery(order.Delivery, includeError: true),
            Items = dto.Items,
        };
    }
}
