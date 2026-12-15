import { fromLocalDateTimeInput, toLocalDateTimeInput } from './promoDateTime';
import { useEffect, useState } from 'react';
import { api, ApiError } from '../../services/api';
import type { InformationSource, PromoCode } from '../../types';

const field = 'field-m';

export function CheckoutOptionsPanel() {
  const [sources, setSources] = useState<InformationSource[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [sourceName, setSourceName] = useState('');
  const [promo, setPromo] = useState<Partial<PromoCode>>({ isActive: true });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [statsFrom, setStatsFrom] = useState('');
  const [statsTo, setStatsTo] = useState('');

  const load = async () => {
    const [sourceRows, promoRows] = await Promise.all([api.admin.getInformationSources(), api.admin.getPromoCodes()]);
    setSources(sourceRows);
    setPromos(promoRows);
  };

  useEffect(() => { void load().catch(() => setError('Не удалось загрузить настройки checkout.')); }, []);

  const addSource = async () => {
    if (!sourceName.trim()) return;
    setBusy(true); setError('');
    try {
      const created = await api.admin.createInformationSource({ name: sourceName.trim(), sortOrder: sources.length * 10 + 10, isActive: true });
      setSources((current) => [...current, created]);
      setSourceName('');
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось добавить источник.'); }
    finally { setBusy(false); }
  };

  const saveSource = async (source: InformationSource) => {
    setBusy(true); setError('');
    try {
      const updated = await api.admin.updateInformationSource(source.id, { name: source.name, sortOrder: source.sortOrder, isActive: source.isActive });
      setSources((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось сохранить источник.'); }
    finally { setBusy(false); }
  };

  const deleteSource = async (id: number) => {
    if (!window.confirm('Удалить вариант источника?')) return;
    setBusy(true); setError('');
    try { await api.admin.deleteInformationSource(id); setSources((current) => current.filter((item) => item.id !== id)); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось удалить источник.'); }
    finally { setBusy(false); }
  };

  const savePromo = async () => {
    if (!promo.code?.trim()) return;
    setBusy(true); setError('');
    try {
      const data = {
        code: promo.code.trim().toUpperCase(), description: promo.description || null,
        discountPercent: promo.discountPercent || null, discountAmount: promo.discountAmount || null,
        minimumOrderAmount: promo.minimumOrderAmount || 0, startsAt: promo.startsAt || null, endsAt: promo.endsAt || null,
        isActive: promo.isActive ?? true, appliesToPromotionalProducts: promo.appliesToPromotionalProducts ?? false, usageLimit: promo.usageLimit || null,
      };
      const saved = promo.id ? await api.admin.updatePromoCode(promo.id, data) : await api.admin.createPromoCode(data);
      setPromos((current) => promo.id ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      setPromo({ isActive: true });
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось сохранить промокод.'); }
    finally { setBusy(false); }
  };

  const togglePromo = async (item: PromoCode, isActive: boolean) => {
    setBusy(true); setError('');
    try {
      const saved = await api.admin.updatePromoCode(item.id, { ...item, isActive });
      setPromos((current) => current.map((row) => row.id === saved.id ? saved : row));
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось изменить промокод.'); }
    finally { setBusy(false); }
  };

  const downloadStats = async () => {
    setBusy(true); setError('');
    try {
      const orders = await api.admin.getOrders(undefined, statsFrom || undefined, statsTo || undefined);
      const rows = orders.filter((order) => order.promoCode);
      const lines = ['Дата;Заказ;Клиент;Промокод;Скидка;Сумма заказа', ...rows.map((order) =>
        [order.createdAt, order.id, order.customerName, order.promoCode, order.discountAmount, order.totalAmount].join(';'))];
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'promo-stats.csv';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось скачать статистику.'); }
    finally { setBusy(false); }
  };

  const deletePromo = async (id: number) => {
    if (!window.confirm('Удалить промокод?')) return;
    setBusy(true); setError('');
    try { await api.admin.deletePromoCode(id); setPromos((current) => current.filter((item) => item.id !== id)); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось удалить промокод.'); }
    finally { setBusy(false); }
  };

  return <div className="mt-8 space-y-6">
    <div className="card-m p-6">
      <h3 className="t-h3 m-0">Источники получения информации</h3>
      <p className="t-body-sm text-muted mt-2">Эти варианты посетитель увидит в checkout. Их можно переименовать, отключить или удалить.</p>
      {error && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
      <div className="mt-4 flex gap-2"><input value={sourceName} onChange={(event) => setSourceName(event.target.value)} className={`${field} flex-1`} placeholder="Новый вариант" /><button type="button" disabled={busy} onClick={() => void addSource()} className="btn-m btn-m-primary">Добавить</button></div>
      <div className="mt-4 space-y-2">{sources.map((source) => <div key={source.id} className="flex flex-wrap items-center gap-2"><input value={source.name} onChange={(event) => setSources((current) => current.map((item) => item.id === source.id ? { ...item, name: event.target.value } : item))} className={`${field} min-w-[240px] flex-1`} /><label className="flex items-center gap-1 text-xs text-muted"><input type="checkbox" checked={source.isActive} onChange={(event) => setSources((current) => current.map((item) => item.id === source.id ? { ...item, isActive: event.target.checked } : item))} /> активно</label><button type="button" disabled={busy} onClick={() => void saveSource(source)} className="text-xs text-forest underline">Сохранить</button><button type="button" disabled={busy} onClick={() => void deleteSource(source.id)} className="text-xs text-accent underline">Удалить</button></div>)}</div>
    </div>

    <div className="card-m p-6">
      <h3 className="t-h3 m-0">Промокоды</h3>
      <p className="t-body-sm text-muted mt-2">Создайте код со скидкой в процентах или фиксированной суммой. Не заполняйте оба поля одновременно. Минимальная сумма считается по товарам, к которым применяется промокод.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <input value={promo.code ?? ''} onChange={(event) => setPromo({ ...promo, code: event.target.value.toUpperCase() })} className={field} placeholder="Код, например WELCOME10" />
        <input value={promo.description ?? ''} onChange={(event) => setPromo({ ...promo, description: event.target.value })} className={field} placeholder="Описание" />
        <input type="number" min="0" max="100" value={promo.discountPercent ?? ''} onChange={(event) => setPromo({ ...promo, discountPercent: event.target.value ? Number(event.target.value) : null, discountAmount: null })} className={field} placeholder="Скидка, %" />
        <input type="number" min="0" value={promo.discountAmount ?? ''} onChange={(event) => setPromo({ ...promo, discountAmount: event.target.value ? Number(event.target.value) : null, discountPercent: null })} className={field} placeholder="Скидка, ₽" />
        <input type="number" min="0" value={promo.minimumOrderAmount ?? ''} onChange={(event) => setPromo({ ...promo, minimumOrderAmount: event.target.value ? Number(event.target.value) : 0 })} className={field} placeholder="Минимальная сумма заказа" />
        <input type="number" min="1" value={promo.usageLimit ?? ''} onChange={(event) => setPromo({ ...promo, usageLimit: event.target.value ? Number(event.target.value) : null })} className={field} placeholder="Лимит использований (необязательно)" />
        <label className="text-sm text-muted">Начало действия (местное время)<input type="datetime-local" aria-label="Начало действия (местное время)" value={toLocalDateTimeInput(promo.startsAt)} onChange={(event) => setPromo({ ...promo, startsAt: fromLocalDateTimeInput(event.target.value) })} className={field} /></label>
        <label className="text-sm text-muted">Окончание действия (местное время)<input type="datetime-local" aria-label="Окончание действия (местное время)" value={toLocalDateTimeInput(promo.endsAt)} onChange={(event) => setPromo({ ...promo, endsAt: fromLocalDateTimeInput(event.target.value) })} className={field} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={promo.isActive ?? true} onChange={(event) => setPromo({ ...promo, isActive: event.target.checked })} /> активно</label>
      <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={promo.appliesToPromotionalProducts ?? false} onChange={(event) => setPromo({ ...promo, appliesToPromotionalProducts: event.target.checked })} className="mt-0.5" /> применять промокод также к товарам из категории «Акции»</label>
      <div className="mt-4 flex gap-3"><button type="button" disabled={busy} onClick={() => void savePromo()} className="btn-m btn-m-primary">{promo.id ? 'Сохранить промокод' : 'Добавить промокод'}</button>{promo.id && <button type="button" onClick={() => setPromo({ isActive: true })} className="btn-m btn-m-outline">Отмена</button>}</div>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-sm text-muted">Статистика с<input type="date" value={statsFrom} onChange={(event) => setStatsFrom(event.target.value)} className={field} /></label>
        <label className="text-sm text-muted">по<input type="date" value={statsTo} onChange={(event) => setStatsTo(event.target.value)} className={field} /></label>
        <button type="button" disabled={busy} onClick={() => void downloadStats()} className="btn-m btn-m-outline">Скачать статистику</button>
      </div>
      <div className="mt-5 space-y-2">{promos.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm"><div><span className="font-semibold">{item.code}</span> <span className="text-muted">— {item.discountPercent ? `${item.discountPercent}%` : `${item.discountAmount ?? 0} ₽`}</span><p className="text-xs text-muted">Использован: {item.usedCount}{item.usageLimit ? ` / ${item.usageLimit}` : ''} · {item.appliesToPromotionalProducts ? 'действует на акционные товары' : 'не действует на товары из категории «Акции»'}</p></div><div className="flex items-center gap-3"><label className="flex items-center gap-1 text-xs text-muted"><input type="checkbox" checked={item.isActive} disabled={busy} onChange={(event) => void togglePromo(item, event.target.checked)} />активно</label><button type="button" onClick={() => setPromo(item)} className="text-xs text-forest underline">Изменить</button><button type="button" disabled={busy} onClick={() => void deletePromo(item.id)} className="text-xs text-accent underline">Удалить</button></div></div>)}</div>
    </div>
  </div>;
}
