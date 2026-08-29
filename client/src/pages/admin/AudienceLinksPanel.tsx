import { useEffect, useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import { api } from '../../services/api';
import type { AudienceCard, Product } from '../../types';

/** Подписи карточек — как на главной; набор фиксирован вёрсткой секции. */
const AUDIENCE_LABELS: Record<string, string> = {
  families: 'Семьи',
  athletes: 'Спортсмены',
  seniors: 'Старшее поколение',
  business: 'Деловые люди',
  travelers: 'Путешественники',
  women45: 'Женщины 45+',
};

const MAX_PER_CARD = 4;

const labelCls = 'text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-gray';

export function AudienceLinksPanel() {
  const [cards, setCards] = useState<AudienceCard[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.admin.getAudience(), api.products.getAll()])
      .then(([audience, allProducts]) => {
        setCards(audience);
        setProducts(allProducts);
      })
      .catch(() => setError('Не удалось загрузить список'))
      .finally(() => setLoading(false));
  }, []);

  const save = async (key: string, productIds: number[]) => {
    setSavingKey(key);
    setError(null);
    try {
      const updated = await api.admin.updateAudience(key, productIds);
      setCards((prev) => prev.map((c) => (c.audienceKey === key ? updated : c)));
      setSavedKey(key);
      setTimeout(() => setSavedKey((k) => (k === key ? null : k)), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally {
      setSavingKey(null);
      setAddingTo(null);
    }
  };

  const add = (card: AudienceCard, productId: number) =>
    save(card.audienceKey, [...card.products.map((p) => p.id), productId]);

  const remove = (card: AudienceCard, productId: number) =>
    save(card.audienceKey, card.products.filter((p) => p.id !== productId).map((p) => p.id));

  if (loading) return <p className="text-[13px] text-warm-gray">Загрузка…</p>;

  return (
    <section className="mb-10 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h3 className="m-0 font-display text-[18px] font-semibold text-ink">
        «Подходит каждому» — товары на карточках
      </h3>
      <p className="mt-1.5 mb-5 text-[13px] leading-snug text-warm-gray">
        Блок на главной странице. Выберите, какие товары показывать под каждой аудиторией —
        до {MAX_PER_CARD} штук. Пока товары не добавлены, карточка выглядит как раньше, без ссылок.
      </p>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {cards.map((card) => {
          const available = products.filter((p) => !card.products.some((x) => x.id === p.id));
          const full = card.products.length >= MAX_PER_CARD;

          return (
            <div key={card.audienceKey} className="rounded-xl border border-line p-4">
              <div className="flex items-center justify-between gap-3">
                <span className={labelCls}>
                  {AUDIENCE_LABELS[card.audienceKey] ?? card.audienceKey}
                </span>
                {savedKey === card.audienceKey && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-success">
                    <Check size={13} /> Сохранено
                  </span>
                )}
              </div>

              {card.products.length === 0 ? (
                <p className="mt-2 mb-0 text-[13px] text-subtle">Товары не выбраны</p>
              ) : (
                <ul className="mt-2 mb-0 flex list-none flex-col gap-1.5 p-0">
                  {card.products.map((product) => (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-offwhite px-3 py-2"
                    >
                      <span className="text-[13px] leading-snug text-ink">{product.name}</span>
                      <button
                        type="button"
                        onClick={() => remove(card, product.id)}
                        disabled={savingKey === card.audienceKey}
                        aria-label={`Убрать «${product.name}»`}
                        className="shrink-0 rounded-md p-1 text-warm-gray transition-colors hover:bg-white hover:text-red-600 disabled:opacity-50"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {addingTo === card.audienceKey ? (
                <select
                  autoFocus
                  defaultValue=""
                  disabled={savingKey === card.audienceKey}
                  onChange={(e) => e.target.value && add(card, Number(e.target.value))}
                  onBlur={() => setAddingTo(null)}
                  className="mt-3 w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] text-ink"
                >
                  <option value="" disabled>Выберите товар…</option>
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTo(card.audienceKey)}
                  disabled={full || available.length === 0 || savingKey === card.audienceKey}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-white px-3 py-2 text-[12px] font-medium text-primary transition-colors hover:bg-primary/5 disabled:opacity-40"
                >
                  <Plus size={14} />
                  {savingKey === card.audienceKey
                    ? 'Сохранение…'
                    : full
                      ? `Максимум ${MAX_PER_CARD}`
                      : 'Добавить товар'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
