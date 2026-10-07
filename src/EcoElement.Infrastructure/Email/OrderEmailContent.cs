using System.Globalization;
using System.Text;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;

namespace EcoElement.Infrastructure.Email;

public static class OrderEmailContent
{
    private static readonly CultureInfo Russian = CultureInfo.GetCultureInfo("ru-RU");
    private static readonly TimeZoneInfo Moscow = TimeZoneInfo.FindSystemTimeZoneById("Europe/Moscow");

    public static string Subject(Order order, string eventType) => eventType == "Paid"
        ? $"EcoElement — заказ №{order.Id} оплачен" : $"EcoElement — новый заказ №{order.Id}";

    public static string Body(Order order, string eventType, DateTime? paidAt = null)
    {
        var text = new StringBuilder();
        text.AppendLine(Subject(order, eventType));
        text.AppendLine($"Оформлен: {Date(order.CreatedAt)} (Москва)");
        if (eventType == "Paid" && paidAt.HasValue) text.AppendLine($"Оплачен: {Date(paidAt.Value)} (Москва)");
        text.AppendLine(eventType == "Paid" ? "Платёж подтверждён." : "Это уведомление об оформлении; оно не подтверждает оплату.");
        text.AppendLine();
        text.AppendLine($"Покупатель: {order.GuestName ?? string.Join(' ', new[] { order.User?.FirstName, order.User?.LastName }.Where(x => !string.IsNullOrWhiteSpace(x)))}");
        text.AppendLine($"Email: {order.GuestEmail ?? order.User?.Email ?? "не указан"}");
        text.AppendLine($"Телефон: {order.Phone ?? order.User?.Phone ?? "не указан"}");
        text.AppendLine();
        text.AppendLine("Товары:");
        foreach (var item in order.Items.OrderBy(i => i.Id))
            text.AppendLine($"• {item.Product?.Name ?? $"Товар #{item.ProductId}"} — {item.Quantity} шт. × {Money(item.UnitPrice)} = {Money(item.UnitPrice * item.Quantity)}");
        text.AppendLine($"Сумма товаров: {Money(order.Items.Sum(i => i.UnitPrice * i.Quantity))}");
        text.AppendLine($"Промокод: {order.PromoCode ?? "нет"}");
        text.AppendLine($"Скидка: {Money(order.DiscountAmount)}");
        text.AppendLine($"Списано бонусов: {Money(order.BonusUsed)}");
        text.AppendLine($"Доставка: {Money(order.DeliveryCost)}");
        text.AppendLine($"Итого к оплате: {Money(order.TotalAmount)}");
        text.AppendLine($"Способ оплаты: {(order.PaymentMethod == PaymentMethod.Online ? "Онлайн на сайте" : "После подтверждения менеджером")}");
        text.AppendLine();
        if (order.Delivery is { } delivery)
        {
            var mode = delivery.DeliveryMode switch { 3 => "Склад — дверь", 4 => "Склад — склад", 7 => "Склад — постамат", _ => $"Режим {delivery.DeliveryMode}" };
            text.AppendLine($"Способ доставки: СДЭК, {mode}, тариф {delivery.TariffCode}");
            text.AppendLine($"Получатель: {delivery.RecipientName ?? order.GuestName ?? order.User?.FirstName}");
            text.AppendLine($"Адрес: {delivery.Address}");
            if (!string.IsNullOrWhiteSpace(delivery.PointCode)) text.AppendLine($"ПВЗ / постамат: {delivery.PointCode}");
            text.AppendLine($"Пункт сдачи: {delivery.ShipmentPoint}");
            if (!string.IsNullOrWhiteSpace(delivery.TrackingNumber)) text.AppendLine($"Номер СДЭК: {delivery.TrackingNumber}");
        }
        else text.AppendLine($"Адрес / доставка: {order.ShippingAddress ?? "не указаны"}");
        if (!string.IsNullOrWhiteSpace(order.Comment)) text.AppendLine($"Комментарий: {order.Comment}");
        return text.ToString();
    }

    private static string Date(DateTime value) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(value, DateTimeKind.Utc), Moscow).ToString("dd.MM.yyyy HH:mm", Russian);
    private static string Money(decimal value) => value.ToString("N2", Russian) + " ₽";
}
