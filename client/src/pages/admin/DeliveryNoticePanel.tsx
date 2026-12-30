import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { DELIVERY_NOTICE_TEXT_KEY, parseDeliveryNotice, type DeliveryNoticeContent } from '../../content/deliveryNotice';

export function DeliveryNoticePanel({ value, onSaved }: { value?: string; onSaved: (key: string, value: string) => void }) {
  const [draft, setDraft] = useState<DeliveryNoticeContent>(() => parseDeliveryNotice(value));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => setDraft(parseDeliveryNotice(value)), [value]);

  const update = <K extends keyof DeliveryNoticeContent>(key: K, nextValue: DeliveryNoticeContent[K]) => {
    setDraft((current) => ({ ...current, [key]: nextValue }));
    setSaved(false);
  };

  const save = async () => {
    setError('');
    setSaved(false);
    if (!draft.message.trim()) {
      setError('Добавьте текст уведомления.');
      return;
    }
    if (draft.startsAt && draft.endsAt && draft.startsAt > draft.endsAt) {
      setError('Дата окончания не может быть раньше даты начала.');
      return;
    }
    setSaving(true);
    try {
      const next = JSON.stringify(draft);
      await api.admin.updateText(DELIVERY_NOTICE_TEXT_KEY, next);
      onSaved(DELIVERY_NOTICE_TEXT_KEY, next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Не удалось сохранить уведомление.');
    } finally {
      setSaving(false);
    }
  };

  const disable = async () => {
    const nextDraft = { ...draft, isActive: false };
    setDraft(nextDraft);
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const next = JSON.stringify(nextDraft);
      await api.admin.updateText(DELIVERY_NOTICE_TEXT_KEY, next);
      onSaved(DELIVERY_NOTICE_TEXT_KEY, next);
      setSaved(true);
    } catch {
      setError('Не удалось выключить уведомление. Попробуйте сохранить ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card-m mb-4 p-6" aria-labelledby="delivery-notice-heading">
      <h3 id="delivery-notice-heading" className="t-h3 m-0">Уведомление о доставке в праздничные дни</h3>
      <p className="t-body text-muted mt-3 m-0">Сообщение появится в корзине, если в ней есть товары и текущая дата входит в выбранный период. Даты начала и окончания включаются.</p>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="mt-4 text-sm text-green-700">Настройки уведомления сохранены.</p>}

      <label className="mt-5 block text-sm text-charcoal" htmlFor="delivery-notice-message">
        Текст уведомления
        <textarea
          id="delivery-notice-message"
          value={draft.message}
          onChange={(event) => update('message', event.target.value)}
          maxLength={600}
          rows={3}
          className="field-m mt-1 w-full"
          placeholder="Например: В праздничные дни доставка может занять больше времени. Заказы начнём отправлять с 9 января."
        />
      </label>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-charcoal">
          Показывать с
          <input type="date" value={draft.startsAt} onChange={(event) => update('startsAt', event.target.value)} className="field-m mt-1" />
        </label>
        <label className="block text-sm text-charcoal">
          Показывать по
          <input type="date" value={draft.endsAt} onChange={(event) => update('endsAt', event.target.value)} className="field-m mt-1" />
        </label>
      </div>

      <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-charcoal">
        <input type="checkbox" checked={draft.isActive} onChange={(event) => update('isActive', event.target.checked)} className="h-4 w-4 accent-primary" />
        Показывать уведомление
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить уведомление'}</Button>
        <button type="button" onClick={() => void disable()} disabled={saving || !draft.isActive} className="btn-m btn-m-outline btn-m-sm disabled:opacity-60">Выключить сейчас</button>
      </div>
    </section>
  );
}
