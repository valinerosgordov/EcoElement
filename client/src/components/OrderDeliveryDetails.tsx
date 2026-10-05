import type { OrderDelivery } from '../types';

const statusLabels: Record<string, string> = {
  awaiting_payment: 'Ожидает оплаты',
  submitting: 'Регистрируется в СДЭК',
  accepted: 'СДЭК проверяет отправление',
  created: 'Зарегистрировано в СДЭК',
  needs_attention: 'Требуется проверка магазина',
};
const modeLabels: Record<number, string> = { 3: 'Курьер до двери', 4: 'Пункт выдачи', 7: 'Постамат' };

export function OrderDeliveryDetails({ delivery, showError = false }: { delivery?: OrderDelivery | null; showError?: boolean }) {
  if (!delivery) return null;
  return <div className="my-3 space-y-1 text-sm">
    <p>Доставка: {delivery.provider.toLowerCase() === 'cdek' ? 'СДЭК' : delivery.provider} · {modeLabels[delivery.deliveryMode] ?? 'Доставка'}</p>
    {delivery.recipientName && <p>Получатель: {delivery.recipientName}</p>}
    {delivery.pointCode && <p>Пункт: {delivery.pointCode}</p>}
    {delivery.address && <p>{delivery.address}</p>}
    <p>Отправление: {statusLabels[delivery.status] ?? delivery.status}</p>
    {delivery.trackingNumber && <p>Трек-номер: <span className="font-medium">{delivery.trackingNumber}</span></p>}
    {showError && ['submitting', 'accepted', 'created', 'needs_attention'].includes(delivery.status) && <p className="text-warm-gray">Отмена заказа на сайте не отменяет отправление в СДЭК. При необходимости отмените его в личном кабинете СДЭК.</p>}
    {showError && delivery.error && <p className="text-red-600">{delivery.error}</p>}
  </div>;
}
