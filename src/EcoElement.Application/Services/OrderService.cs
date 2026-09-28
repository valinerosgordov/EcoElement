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
    PromoCodeService? promoCodeService = null)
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

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);

        foreach (var item in dto.Items)
        {
            if (!productMap.TryGetValue(item.ProductId, out var product))
                return Result<OrderDto>.Failure($"Продукт с ID {item.ProductId} не найден");

            if (!product.IsAvailable)
                return Result<OrderDto>.Failure($"Продукт «{product.Name}» недоступен");

            var unitPrice = product.Price ?? 0;
            subtotal += unitPrice * item.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
            });
        }

        var deliveryCost = Math.Max(0, dto.DeliveryCost);
        PromoCodeValidation? promo = null;
        if (!string.IsNullOrWhiteSpace(dto.PromoCode))
        {
            if (promoCodeService is null)
                return Result<OrderDto>.Failure("Промокоды временно недоступны");
            var promoResult = await promoCodeService.ValidateAsync(dto.PromoCode, subtotal, ct);
            if (!promoResult.IsSuccess || promoResult.Value is not { } validatedPromo)
                return Result<OrderDto>.Failure(promoResult.Error ?? "Промокод недоступен");
            promo = validatedPromo;
            order.PromoCode = promo.PromoCode.Code;
            order.DiscountAmount = promo.DiscountAmount;
        }

        // Order creation, bonus spend and bonus earn must be atomic: a failure in any
        // step must not leave the user's balance debited without a persisted order
        // (previously the spend ran first with a hardcoded orderId=0, which both
        // violated the BonusTransactions FK and burned bonuses on any later failure).
        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            order.DeliveryCost = deliveryCost;
            order.TotalAmount = subtotal + deliveryCost - order.DiscountAmount;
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
                created.TotalAmount = subtotal + deliveryCost - created.DiscountAmount - bonusUsed;
            }

            // Earn bonuses on the goods actually paid for — delivery cost excluded.
            var goodsPaid = subtotal - created.DiscountAmount - bonusUsed;
            await bonusService.EarnAsync(userId, created.Id, goodsPaid, token);
            created.BonusEarned = Math.Round(goodsPaid * BonusService.EarnRate, 2);
            await orderRepository.UpdateAsync(created, token);
            if (promo is not null)
                await promoCodeService!.IncrementUsageAsync(promo.PromoCode, token);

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

        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var productMap = products.ToDictionary(p => p.Id);

        foreach (var item in dto.Items)
        {
            if (!productMap.TryGetValue(item.ProductId, out var product))
                return Result<OrderDto>.Failure($"Продукт с ID {item.ProductId} не найден");

            if (!product.IsAvailable)
                return Result<OrderDto>.Failure($"Продукт «{product.Name}» недоступен");

            var unitPrice = product.Price ?? 0;
            total += unitPrice * item.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
            });
        }

        var deliveryCost = Math.Max(0, dto.DeliveryCost);
        PromoCodeValidation? promo = null;
        if (!string.IsNullOrWhiteSpace(dto.PromoCode))
        {
            if (promoCodeService is null)
                return Result<OrderDto>.Failure("Промокоды временно недоступны");
            var promoResult = await promoCodeService.ValidateAsync(dto.PromoCode, total, ct);
            if (!promoResult.IsSuccess || promoResult.Value is not { } validatedPromo)
                return Result<OrderDto>.Failure(promoResult.Error ?? "Промокод недоступен");
            promo = validatedPromo;
            order.PromoCode = promo.PromoCode.Code;
            order.DiscountAmount = promo.DiscountAmount;
        }
        order.DeliveryCost = deliveryCost;
        order.TotalAmount = total + deliveryCost - order.DiscountAmount;

        var created = await orderRepository.AddAsync(order, ct);
        if (promo is not null)
            await promoCodeService!.IncrementUsageAsync(promo.PromoCode, ct);
        return Result<OrderDto>.Success(MapToDto(created, productMap) with { PaymentAccessToken = paymentToken });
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

        order.Status = status;
        order.UpdatedAt = DateTime.UtcNow;
        await orderRepository.UpdateAsync(order, ct);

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
            DeliveryCost = order.DeliveryCost,
            ShippingAddress = order.ShippingAddress,
            Phone = order.Phone,
            Comment = order.Comment,
            InformationSource = order.InformationSource,
            PromoCode = order.PromoCode,
            DiscountAmount = order.DiscountAmount,
            CreatedAt = order.CreatedAt,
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
            Items = dto.Items,
        };
    }
}
