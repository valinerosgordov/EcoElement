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

        var created = await gateway.CreatePaymentAsync(
            new GatewayPaymentRequest(orderId, order.TotalAmount, $"Оплата заказа №{orderId} — EcoElement"),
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
