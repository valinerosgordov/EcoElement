using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Domain.Interfaces;
using Microsoft.Extensions.Logging;

namespace EcoElement.Application.Services;

public sealed class PaymentService(
    IOrderRepository orderRepository,
    IPaymentRepository paymentRepository,
    IProductRepository productRepository,
    IPaymentGateway gateway,
    IUnitOfWork unitOfWork,
    ILogger<PaymentService> logger)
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

        // One open payment per order: reuse the existing redirect instead of stacking a
        // new gateway payment on every click (abandoned checkouts, page reloads).
        if (existing is not null)
        {
            var existingUrl = existing.ConfirmationUrl;
            var refreshed = await gateway.GetPaymentAsync(existing.GatewayPaymentId, ct);
            if (refreshed.Value is { Status: PaymentStatus.Pending } && !string.IsNullOrWhiteSpace(existingUrl))
            {
                return Result<PaymentInitiationDto>.Success(new PaymentInitiationDto
                {
                    OrderId = orderId,
                    GatewayPaymentId = existing.GatewayPaymentId,
                    ConfirmationUrl = existingUrl,
                });
            }
            // Canceled or expired on the gateway side — fall through and create a replacement.
        }

        if (order.TotalAmount < 1m)
            return Result<PaymentInitiationDto>.Failure("Сумма заказа слишком мала для онлайн-оплаты — свяжитесь с нами");

        // Fiscal receipt (the shop has mandatory 54-ФЗ fiscalization in YooKassa).
        var products = await productRepository.GetAllIncludingUnavailableAsync(ct);
        var receiptLines = BuildReceiptLines(order, products.ToDictionary(p => p.Id));

        var created = await gateway.CreatePaymentAsync(
            new GatewayPaymentRequest(
                orderId,
                order.TotalAmount,
                $"Оплата заказа №{orderId} — EcoElement",
                CustomerEmail: order.GuestEmail ?? order.User?.Email,
                CustomerPhone: order.Phone,
                ReceiptLines: receiptLines),
            ct);
        if (!created.IsSuccess)
        {
            logger.LogWarning("Gateway payment creation failed for order {OrderId}: {Error}", orderId, created.Error);
            return Result<PaymentInitiationDto>.Failure("Не удалось начать оплату. Попробуйте ещё раз через несколько минут.");
        }

        var gatewayPayment = created.Value!;
        var payment = new Payment
        {
            OrderId = orderId,
            GatewayPaymentId = gatewayPayment.Id,
            Status = PaymentStatus.Pending,
            Amount = order.TotalAmount,
            ConfirmationUrl = gatewayPayment.ConfirmationUrl,
        };
        await paymentRepository.AddAsync(payment, ct);

        return Result<PaymentInitiationDto>.Success(new PaymentInitiationDto
        {
            OrderId = orderId,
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
    public async Task HandleNotificationAsync(string? gatewayPaymentId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(gatewayPaymentId))
            return;

        var payment = await paymentRepository.GetByGatewayPaymentIdAsync(gatewayPaymentId, ct);
        if (payment is null)
        {
            // Unknown payment: the caller still answers 200 so the gateway stops retrying.
            logger.LogWarning("Payment notification for unknown gateway payment {GatewayPaymentId}", gatewayPaymentId);
            return;
        }

        // Terminal states are idempotent no-ops — notifications arrive more than once.
        if (payment.Status is PaymentStatus.Succeeded or PaymentStatus.Canceled)
            return;

        var order = await orderRepository.GetByIdAsync(payment.OrderId, ct);
        if (order is null)
        {
            logger.LogWarning("Payment {GatewayPaymentId} references missing order {OrderId}", gatewayPaymentId, payment.OrderId);
            return;
        }

        await SyncWithGatewayAsync(payment, order, ct);
    }

    /// <summary>
    /// Builds fiscal receipt lines for an order. The merchant cabinet enforces 54-ФЗ
    /// fiscalization, and YooKassa rejects a payment whose receipt lines do not sum up to
    /// the payment amount kopeck-exact — hence the integer-kopeck allocation below.
    /// </summary>
    private static List<GatewayReceiptLine> BuildReceiptLines(Order order, IReadOnlyDictionary<int, Product> productMap)
    {
        static long Kopecks(decimal value) => (long)Math.Round(value * 100m, MidpointRounding.AwayFromZero);

        long discount = Kopecks(order.BonusUsed);
        long goods = order.Items.Sum(i => Kopecks(i.UnitPrice) * i.Quantity);

        // Per-line totals after a proportional bonus discount. The last goods line takes
        // the remainder so the lines sum up to (goods - discount) exactly.
        long allocated = 0;
        var lineTotals = new List<(string Name, int Qty, long TotalK)>(order.Items.Count);
        var items = order.Items as IReadOnlyList<OrderItem>;
        for (int i = 0; i < items.Count; i++)
        {
            var item = items[i];
            long gross = Kopecks(item.UnitPrice) * item.Quantity;
            long lineK = discount > 0 && goods > 0 ? gross - discount * gross / goods : gross;
            if (i == items.Count - 1)
                lineK = goods - discount - allocated;
            else
                allocated += lineK;

            productMap.TryGetValue(item.ProductId, out var product);
            lineTotals.Add((product?.Name ?? $"Товар {item.ProductId}", item.Quantity, lineK));
        }

        long delivery = Kopecks(order.DeliveryCost);
        if (delivery > 0)
            lineTotals.Add(("Доставка", 1, delivery));

        // Unit prices floor to whole kopecks; the global deficit (always < total quantity)
        // is covered kopeck-by-kopeck. A leftover smaller than every quantity is absorbed
        // by splitting one line into (qty-1) + 1 units — the single unit is freely adjustable.
        var result = new List<GatewayReceiptLine>(lineTotals.Count);
        long deficit = 0;
        foreach (var (name, qty, totalK) in lineTotals)
        {
            long unit = totalK / qty;
            deficit += totalK - unit * qty;
            result.Add(new GatewayReceiptLine(name, qty, unit / 100m,
                name == "Доставка" ? GatewayPaymentSubjects.Service : GatewayPaymentSubjects.Commodity));
        }

        for (int i = 0; i < result.Count; i++)
        {
            while (deficit >= lineTotals[i].Qty)
            {
                result[i] = result[i] with { UnitAmount = result[i].UnitAmount + 0.01m };
                deficit -= lineTotals[i].Qty;
            }
        }

        if (deficit > 0)
        {
            for (int i = result.Count - 1; i >= 0; i--)
            {
                if (lineTotals[i].Qty <= 1)
                {
                    result[i] = result[i] with { UnitAmount = result[i].UnitAmount + deficit / 100m };
                    deficit = 0;
                    break;
                }

                var (name, qty, _) = lineTotals[i];
                result[i] = result[i] with { Quantity = qty - 1 };
                result.Add(result[i] with { Quantity = 1, UnitAmount = result[i].UnitAmount + deficit / 100m });
                deficit = 0;
                break;
            }
        }

        return result;
    }

    private async Task SyncWithGatewayAsync(Payment payment, Order order, CancellationToken ct)
    {
        var fetched = await gateway.GetPaymentAsync(payment.GatewayPaymentId, ct);
        if (!fetched.IsSuccess || fetched.Value is not { } remote)
        {
            // Keep local state; status polling or the next notification retries.
            logger.LogWarning("Failed to fetch gateway payment {GatewayPaymentId}: {Error}",
                payment.GatewayPaymentId, fetched.Error);
            return;
        }

        // Bind the remote payment to OUR order before trusting anything in it.
        if (remote.MetadataOrderId is int metadataOrderId && metadataOrderId != payment.OrderId)
        {
            logger.LogCritical(
                "Gateway payment {GatewayPaymentId} metadata points to order {MetadataOrderId} while local payment row belongs to order {OrderId} — refusing to apply",
                payment.GatewayPaymentId, metadataOrderId, payment.OrderId);
            return;
        }

        if (remote.Status == PaymentStatus.Succeeded)
        {
            if (Math.Abs(remote.Amount - payment.Amount) > 0.01m)
            {
                logger.LogCritical(
                    "Gateway payment {GatewayPaymentId} amount {RemoteAmount} does not match expected {ExpectedAmount} for order {OrderId} — order not confirmed",
                    payment.GatewayPaymentId, remote.Amount, payment.Amount, payment.OrderId);
                return;
            }

            var now = DateTime.UtcNow;
            await unitOfWork.ExecuteInTransactionAsync(async token =>
            {
                payment.Status = PaymentStatus.Succeeded;
                payment.PaidAt = now;
                payment.UpdatedAt = now;
                await paymentRepository.UpdateAsync(payment, token);

                if (order.Status == OrderStatus.Pending)
                {
                    // Paid online: no manager-confirmation round needed.
                    order.Status = OrderStatus.Confirmed;
                    order.UpdatedAt = now;
                    await orderRepository.UpdateAsync(order, token);
                }

                return Result<bool>.Success(true);
            }, ct);
            return;
        }

        if (remote.Status != payment.Status)
        {
            payment.Status = remote.Status;
            payment.UpdatedAt = DateTime.UtcNow;
            await paymentRepository.UpdateAsync(payment, ct);
        }
    }
}
