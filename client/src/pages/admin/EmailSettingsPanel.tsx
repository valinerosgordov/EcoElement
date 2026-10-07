import { useEffect, useState } from 'react';
import { api, ApiError } from '../../services/api';
import { AutoResizeTextarea } from '../../components/AutoResizeTextarea';
import type { EmailSettings, OrderEmailDelivery } from '../../types/emailSettings';

const statusLabels: Record<OrderEmailDelivery['status'], string> = {
  Pending: 'В очереди', Sending: 'Отправляется', Sent: 'Принято почтовым сервером', Failed: 'Ошибка отправки',
};

function displayDate(value: string) {
  const date = new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`);
  return date.toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short' });
}

export function EmailSettingsPanel() {
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [recipients, setRecipients] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [deliveries, setDeliveries] = useState<OrderEmailDelivery[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void Promise.all([api.admin.getEmailSettings(), api.admin.getEmailDeliveries()])
      .then(([loaded, rows]) => {
        if (!active) return;
        setSettings(loaded); setRecipients(loaded.recipients.join('\n'));
        setEnabled(loaded.enabled); setDeliveries(rows);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Не удалось загрузить настройки почты.');
      });
    return () => { active = false; };
  }, []);

  const save = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const saved = await api.admin.updateEmailSettings({
        enabled,
        recipients: [...new Set(recipients.split(/[\s;,]+/).map((value) => value.trim()).filter(Boolean))],
      });
      setSettings(saved); setEnabled(saved.enabled); setRecipients(saved.recipients.join('\n'));
      setNotice('Настройки сохранены.');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось сохранить настройки почты.'); }
    finally { setBusy(false); }
  };

  const refreshDeliveries = async () => {
    setBusy(true); setError('');
    try { setDeliveries(await api.admin.getEmailDeliveries()); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось обновить журнал отправки.'); }
    finally { setBusy(false); }
  };

  return <section className="card-m mt-8 p-6" aria-labelledby="email-settings-heading">
    <h3 id="email-settings-heading" className="t-h3 m-0">Письма о заказах</h3>
    <p className="t-body-sm text-muted mt-2">Отдельное письмо после оформления заказа и после успешной оплаты. Отправитель: Ecoelement@inbox.ru.</p>
    {error && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
    {notice && <p role="status" className="mt-3 text-sm text-forest">{notice}</p>}
    {!settings && !error && <p role="status" className="mt-4 text-sm text-muted">Загружаем настройки…</p>}
    {settings && <>
      <p className="mt-3 rounded-xl border border-line p-3 text-sm">{settings.configurationMessage}</p>
      <label className="mt-4 block text-sm font-medium" htmlFor="order-email-recipients">Получатели писем</label>
      <AutoResizeTextarea id="order-email-recipients" rows={2} className="field-m mt-2 w-full" value={recipients}
        onChange={(event) => setRecipients(event.target.value)} disabled={busy} aria-describedby="email-recipients-hint" />
      <p id="email-recipients-hint" className="mt-1 text-xs text-muted">Каждый адрес с новой строки. Можно указать несколько получателей.</p>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} disabled={busy || (!settings.smtpReady && !enabled)} />
        Отправлять уведомления о новых заказах и оплатах
      </label>
      <p className="mt-2 text-xs text-muted">После включения отправляются уведомления о новых событиях. Старые заказы не рассылаются.</p>
      <button type="button" disabled={busy} onClick={() => void save()} className="btn-m btn-m-primary mt-4">{busy ? 'Подождите…' : 'Сохранить настройки почты'}</button>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold">Последние отправки</h4>
        <button type="button" disabled={busy} onClick={() => void refreshDeliveries()} className="text-sm text-forest underline">Обновить журнал</button>
      </div>
      <p className="mt-1 text-xs text-muted">Время московское. Принятие письма сервером не подтверждает его появление во входящих.</p>
      {deliveries.length === 0 ? <p className="mt-3 text-sm text-muted">Отправок пока нет.</p> : <ul className="mt-3 space-y-2">
        {deliveries.map((delivery) => <li key={delivery.id} className="rounded-xl border border-line p-3 text-sm break-words">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-medium">Заказ №{delivery.orderId} — {delivery.eventType === 'Paid' ? 'Оплачен' : 'Оформлен'}</span>
            <span>{statusLabels[delivery.status]}</span>
          </div>
          <p className="mt-1">{delivery.recipient}</p>
          <p className="mt-1 text-xs text-muted">{displayDate(delivery.sentAt ?? delivery.createdAt)} · Попыток: {delivery.attempts}</p>
          {delivery.lastError && <p className="mt-2 text-xs text-accent">{delivery.lastError}</p>}
        </li>)}
      </ul>}
    </>}
  </section>;
}
