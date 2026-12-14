using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace EcoElement.Application.Services;

public sealed class PaymentService(
    IOrderRepository orderRepository,
    IPaymentRepository paymentRepository,
    IProductRepository productRepository,
    IPaymentGateway gateway,
    IUnitOfWork unitOfWork,
    ILogger<PaymentService> logger,
    BonusService bonusService)
{
    private const string NotConfiguredError =
        "Онлайн-оплата временно недоступна. Выберите оплату после подтверждения заказа — менеджер свяжется с вами.";

    /// <summary>Creates (or resumes) a gateway payment for a pending order and returns the redirect URL.</summary>
    public async Task<Result<PaymentInitiationDto>> InitiateAsync(int orderId, CancellationToken ct = default)
    {
        if (!gateway.IsEnabled)
            return Result<PaymentInitiationDto>.Failure(NotConfiguredError);

        var order = await orderRepository.GetByIdAsync(orderId, ct);
        if (order is null)
            return Result<PaymentInitiationDto>.Failure("Заказ не найден");

        if (order.Status != OrderStatus.Pending)
            return Result<PaymentInitiationDto>.Failure("Заказ уже обработан — онлайн-оплата больше не требуется");

        var existing = await paymentRepository.GetByOrderIdAsync(orderId, ct);
        if (existing is { Status: PaymentStatus.Succeeded })
            return Result<PaymentInitiationDto>.Failure("Заказ уже оплачен");

        // A reserved attempt survives timeouts and process restarts. Never replace it
        // while the outcome is unknown; YooKassa only guarantees idempotency for 24h.
        if (existing is { RequestJson: not null } && existing.GatewayPaymentId.StartsWith("attempt:", StringComparison.Ordinal))
            return await CompleteAttemptAsync(existing, order, ct);

        if (existing is not null)
        {
            var refreshed = await gateway.GetPaymentAsync(existing.GatewayPaymentId, ct);
            if (!refreshed.IsSuccess || refreshed.Value is not { } remote)
                return Result<PaymentInitiationDto>.Failure("Не удалось проверить предыдущий платёж. Попробуйте позже — повторная оплата пока не создаётся.");

            if (!await ApplyGatewayStateAsync(existing, order, remote, ct))
                return Result<PaymentInitiationDto>.Failure("Не удалось подтвердить данные платежа. Свяжитесь с магазином.");
            if (remote.Status == PaymentStatus.Succeeded)
                return Result<PaymentInitiationDto>.Failure("Платёж уже завершён. Обновите статус заказа.");

            if (remote.Status == PaymentStatus.Pending && !string.IsNullOrWhiteSpace(existing.ConfirmationUrl))
            {
                return Result<PaymentInitiationDto>.Success(new PaymentInitiationDto
                {
                    OrderId = orderId,
                    GatewayPaymentId = existing.GatewayPaymentId,
                    ConfirmationUrl = existing.ConfirmationUrl,
                });
            }
            // waiting_for_capture, missing redirects and unknown states must not create a replacement.
            if (remote.Status != PaymentStatus.Canceled)
                return Result<PaymentInitiationDto>.Failure("Предыдущий платёж ещё обрабатывается. Проверьте статус позже.");
        }

        if (order.TotalAmount < 1m)
            return Result<PaymentInitiationDto>.Failure("Сумма заказа слишком мала для онлайн-оплаты — свяжитесь с нами");

        // Fiscal receipt (the shop has mandatory 54-ФЗ fiscalization in YooKassa).
        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var receiptLines = BuildReceiptLines(order, products.ToDictionary(p => p.Id));

        var key = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes($"eco:{orderId}:{existing?.GatewayPaymentId ?? "initial"}")));
        var request = new GatewayPaymentRequest(
                orderId,
                order.TotalAmount,
                $"Оплата заказа №{orderId} — EcoElement",
                CustomerEmail: order.GuestEmail ?? order.User?.Email,
                CustomerPhone: order.Phone,
                ReceiptLines: receiptLines,
                IdempotenceKey: key);
        Payment? reservedAttempt = null;
        var reservation = await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            // Serialize reservation with cancellation, which returns reserved bonuses.
            await orderRepository.ReloadAsync(order, token);
            if (order.Status != OrderStatus.Pending)
                return Result<bool>.Failure("Заказ уже обработан — онлайн-оплата больше не требуется");
            reservedAttempt = await paymentRepository.GetOrAddAttemptAsync(new Payment
            {
                OrderId = orderId,
                GatewayPaymentId = $"attempt:{key[..32]}",
                IdempotenceKey = key,
                RequestJson = JsonSerializer.Serialize(request),
                Amount = order.TotalAmount,
            }, token);
            return Result<bool>.Success(true);
        }, ct);
        if (!reservation.IsSuccess)
            return Result<PaymentInitiationDto>.Failure(reservation.Error!);
        var attempt = reservedAttempt!;

        // A concurrent initiation may already have completed the same reserved attempt.
        if (!attempt.GatewayPaymentId.StartsWith("attempt:", StringComparison.Ordinal))
            return await InitiateAsync(orderId, ct);

        return await CompleteAttemptAsync(attempt, order, ct);
    }

    private async Task<Result<PaymentInitiationDto>> CompleteAttemptAsync(Payment payment, Order order, CancellationToken ct)
    {
        if (DateTime.UtcNow - payment.CreatedAt >= TimeSpan.FromHours(23))
            return Result<PaymentInitiationDto>.Failure("Нужно проверить платёж с менеджером. Срок безопасного повтора истёк; новая оплата автоматически не создаётся.");

        var request = JsonSerializer.Deserialize<GatewayPaymentRequest>(payment.RequestJson!);
        if (request is null)
            return Result<PaymentInitiationDto>.Failure("Не удалось восстановить платёж. Свяжитесь с магазином.");

        var created = await gateway.CreatePaymentAsync(request, ct);
        if (!created.IsSuccess)
        {
            logger.LogWarning("Gateway payment creation failed for order {OrderId}: {Error}", order.Id, created.Error);
            return Result<PaymentInitiationDto>.Failure("Не удалось начать оплату. Попробуйте ещё раз через несколько минут.");
        }

        var gatewayPayment = created.Value!;
        payment.GatewayPaymentId = gatewayPayment.Id;
        payment.ConfirmationUrl = gatewayPayment.ConfirmationUrl;
        payment.UpdatedAt = DateTime.UtcNow;
        await paymentRepository.UpdateAsync(payment, ct);
        if (!await ApplyGatewayStateAsync(payment, order, gatewayPayment, ct))
            return Result<PaymentInitiationDto>.Failure("Не удалось подтвердить данные платежа. Свяжитесь с магазином.");

        if (gatewayPayment.Status == PaymentStatus.Succeeded)
            return Result<PaymentInitiationDto>.Failure("Платёж уже завершён. Обновите статус заказа.");
        if (gatewayPayment.Status != PaymentStatus.Pending || string.IsNullOrWhiteSpace(payment.ConfirmationUrl))
            return Result<PaymentInitiationDto>.Failure("Платёж обрабатывается. Проверьте статус заказа.");

        return Result<PaymentInitiationDto>.Success(new PaymentInitiationDto
        {
            OrderId = order.Id,
            GatewayPaymentId = payment.GatewayPaymentId,
            ConfirmationUrl = payment.ConfirmationUrl!,
        });
    }
    /// <summary>Re-checks the order's payment against the gateway and returns the current state.</summary>
    public async Task<Result<OrderPaymentStatusDto>> GetOrderStatusAsync(int orderId, CancellationToken ct = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, ct);
        if (order is null)
            return Result<OrderPaymentStatusDto>.Failure("Заказ не найден");

        var payment = await paymentRepository.GetByOrderIdAsync(orderId, ct);
        if (payment is null)
        {
            return Result<OrderPaymentStatusDto>.Success(new OrderPaymentStatusDto
            {
                OrderId = orderId,
                PaymentStatus = "none",
                OrderStatus = order.Status.ToString(),
                Amount = order.TotalAmount,
            });
        }

        await SyncWithGatewayAsync(payment, order, ct);

        return Result<OrderPaymentStatusDto>.Success(new OrderPaymentStatusDto
        {
            OrderId = orderId,
            PaymentStatus = PaymentStatusNames.ToApiName(payment.Status),
            OrderStatus = order.Status.ToString(),
            Amount = payment.Amount,
            ConfirmationUrl = payment.Status == PaymentStatus.Succeeded ? null : payment.ConfirmationUrl,
        });
    }

    /// <summary>
    /// Handles a gateway notification. Only the payment id is taken from the payload;
    /// the payment is re-fetched from the gateway API before anything is applied, so a
    /// forged body cannot mark an order paid.
    /// </summary>
    public async Task<bool> HandleNotificationAsync(string? gatewayPaymentId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(gatewayPaymentId))
            return false;

        var payment = await paymentRepository.GetByGatewayPaymentIdAsync(gatewayPaymentId, ct);
        if (payment is null)
        {
            // A notification can race the create response. Ask the provider to retry.
            logger.LogWarning("Payment notification for unknown gateway payment {GatewayPaymentId}", gatewayPaymentId);
            return false;
        }

        // Terminal states are idempotent no-ops — notifications arrive more than once.
        if (payment.Status is PaymentStatus.Succeeded or PaymentStatus.Canceled)
            return true;

        var order = await orderRepository.GetByIdAsync(payment.OrderId, ct);
        if (order is null)
        {
            logger.LogWarning("Payment {GatewayPaymentId} references missing order {OrderId}", gatewayPaymentId, payment.OrderId);
            return false;
        }

        return await SyncWithGatewayAsync(payment, order, ct);
    }

    /// <summary>
    /// Builds fiscal receipt lines for an order. The merchant cabinet enforces 54-ФЗ
    /// fiscalization, and YooKassa rejects a payment whose receipt lines do not sum up to
    /// the payment amount kopeck-exact — hence the integer-kopeck allocation below.
    /// </summary>
    private static List<GatewayReceiptLine> BuildReceiptLines(Order order, IReadOnlyDictionary<int, Product> productMap)
    {
        static long Kopecks(decimal value) => (long)Math.Round(value * 100m, MidpointRounding.AwayFromZero);

        long discount = Kopecks(order.BonusUsed + order.DiscountAmount);
        long goods = order.Items.Sum(i => Kopecks(i.UnitPrice) * i.Quantity);
        discount = Math.Min(discount, goods);

        // Allocate the amount paid cumulatively: rounding each discount separately
        // can make the last line negative when almost all goods are discounted.
        long allocated = 0, cumulative = 0;
        var lineTotals = new List<(string Name, int Qty, long TotalK)>(order.Items.Count + 2);
        var items = order.Items.ToList();
        for (int i = 0; i < items.Count; i++)
        {
            var item = items[i];
            long gross = Kopecks(item.UnitPrice) * item.Quantity;
            cumulative += gross;
            long target = goods > 0
                ? (long)Math.Round((decimal)(goods - discount) * cumulative / goods, MidpointRounding.AwayFromZero)
                : 0;
            long lineK = target - allocated;
            allocated = target;

            productMap.TryGetValue(item.ProductId, out var product);
            lineTotals.Add((product?.Name ?? $"Товар {item.ProductId}", item.Quantity, lineK));
        }

        long packaging = Kopecks(order.PackagingCost);
        if (packaging > 0)
            lineTotals.Add(("Упаковка", 1, packaging));

        long delivery = Kopecks(order.DeliveryCost);
        if (delivery > 0)
            lineTotals.Add(("Доставка", 1, delivery));

        // Split a line between adjacent kopeck prices to preserve its exact total.
        // Goods rounding must never change the separately quoted delivery cost.
        var result = new List<GatewayReceiptLine>(lineTotals.Count);
        foreach (var (name, qty, totalK) in lineTotals)
        {
            long unit = totalK / qty;
            var remainder = (int)(totalK % qty);
            var subject = name is "Доставка" or "Упаковка" ? GatewayPaymentSubjects.Service : GatewayPaymentSubjects.Commodity;
            result.Add(new GatewayReceiptLine(name, qty - remainder, unit / 100m, subject));
            if (remainder > 0)
                result.Add(new GatewayReceiptLine(name, remainder, (unit + 1) / 100m, subject));
        }

        return result;
    }

    private async Task<bool> SyncWithGatewayAsync(Payment payment, Order order, CancellationToken ct)
    {
        if (payment.GatewayPaymentId.StartsWith("attempt:", StringComparison.Ordinal)) return false;
        var fetched = await gateway.GetPaymentAsync(payment.GatewayPaymentId, ct);
        if (!fetched.IsSuccess || fetched.Value is not { } remote)
        {
            // Keep local state; status polling or the next notification retries.
            logger.LogWarning("Failed to fetch gateway payment {GatewayPaymentId}: {Error}",
                payment.GatewayPaymentId, fetched.Error);
            return false;
        }

        return await ApplyGatewayStateAsync(payment, order, remote, ct);
    }

    private async Task<bool> ApplyGatewayStateAsync(Payment payment, Order order, GatewayPayment remote, CancellationToken ct)
    {
        // Terminal local states cannot be downgraded by an older response.
        if (payment.Status == PaymentStatus.Succeeded) return true;
        // Bind the remote payment to OUR order before trusting anything in it.
        if (remote.MetadataOrderId is int metadataOrderId && metadataOrderId != payment.OrderId)
        {
            logger.LogCritical(
                "Gateway payment {GatewayPaymentId} metadata points to order {MetadataOrderId} while local payment row belongs to order {OrderId} — refusing to apply",
                payment.GatewayPaymentId, metadataOrderId, payment.OrderId);
            return false;
        }

        if (remote.Status == PaymentStatus.Succeeded)
        {
            if (remote.Amount != payment.Amount)
            {
                logger.LogCritical(
                    "Gateway payment {GatewayPaymentId} amount {RemoteAmount} does not match expected {ExpectedAmount} for order {OrderId} — order not confirmed",
                    payment.GatewayPaymentId, remote.Amount, payment.Amount, payment.OrderId);
                return false;
            }

            var now = DateTime.UtcNow;
            var applied = await unitOfWork.ExecuteInTransactionAsync(async token =>
            {
                await paymentRepository.ReloadAsync(payment, token);
                await orderRepository.ReloadAsync(order, token);
                if (payment.Status == PaymentStatus.Succeeded) return Result<bool>.Success(true);
                payment.Status = PaymentStatus.Succeeded;
                payment.PaidAt = now;
                payment.UpdatedAt = now;
                await paymentRepository.UpdateAsync(payment, token);

                if (order.UserId is int userId && order.Status != OrderStatus.Cancelled)
                {
                    var goodsPaid = Math.Max(0, order.TotalAmount - order.DeliveryCost - order.PackagingCost);
                    await bonusService.EarnAsync(userId, order.Id, goodsPaid, token);
                    order.BonusEarned = Math.Round(goodsPaid * BonusService.EarnRate, 2);
                }

                if (order.Status == OrderStatus.Pending)
                {
                    // Paid online: no manager-confirmation round needed.
                    order.Status = OrderStatus.Confirmed;
                    order.UpdatedAt = now;
                }
                await orderRepository.UpdateAsync(order, token);

                return Result<bool>.Success(true);
            }, ct);
            return applied.IsSuccess;
        }

        var synced = await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            await paymentRepository.ReloadAsync(payment, token);
            if (payment.Status != PaymentStatus.Succeeded && remote.Status != payment.Status)
            {
                payment.Status = remote.Status;
                payment.UpdatedAt = DateTime.UtcNow;
                await paymentRepository.UpdateAsync(payment, token);
            }
            return Result<bool>.Success(true);
        }, ct);
        return synced.IsSuccess;
    }
}
