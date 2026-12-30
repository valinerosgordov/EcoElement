import { AutoResizeTextarea } from '../../components/AutoResizeTextarea';
import { useMemo, useState } from 'react';
import { api } from '../../services/api';
import { ImageUploadField } from './AdminBlogPanel';
import { TEXT_REGISTRY, TEXT_SECTIONS, type TextEntry } from '../../content/textRegistry';
import { PROMO_BANNER_TEXT_KEY } from '../../content/promoBanner';
import { PromoBannerPanel } from './PromoBannerPanel';
import { DELIVERY_NOTICE_TEXT_KEY } from '../../content/deliveryNotice';
import { DeliveryNoticePanel } from './DeliveryNoticePanel';

interface SavedText {
  key: string;
  value: string;
  description?: string;
}

/**
 * Вкладка «Контент» — редактирование текстов сайта.
 *
 * Поля берутся из TEXT_REGISTRY, а ключи, которые уже есть в базе, но ещё не
 * добавлены в реестр, показываются в секции «Дополнительные тексты».
 * Значение поля — сохранённое в базе, иначе дефолт из реестра.
 */
export function ContentTab({
  texts,
  onSaved,
  onOpenProducts,
}: {
  texts: SavedText[];
  onSaved: (key: string, value: string) => void;
  onOpenProducts: () => void;
}) {
  const [query, setQuery] = useState('');
  const [openSection, setOpenSection] = useState<string | null>(TEXT_SECTIONS[0] ?? null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saved = useMemo(() => Object.fromEntries(texts.map((t) => [t.key, t.value])), [texts]);
  const entries = useMemo<TextEntry[]>(() => {
    const registryKeys = new Set(TEXT_REGISTRY.map((entry) => entry.key));
    const dynamicEntries = texts
      .filter((text) => !registryKeys.has(text.key) && text.key !== PROMO_BANNER_TEXT_KEY && text.key !== DELIVERY_NOTICE_TEXT_KEY)
      .map((text) => ({
        key: text.key,
        label: text.description || text.key,
        section: 'Дополнительные тексты',
        value: text.value,
        multiline: text.value.includes('\n'),
      }));
    return [...TEXT_REGISTRY, ...dynamicEntries];
  }, [texts]);
  const currentValue = (e: TextEntry) => drafts[e.key] ?? saved[e.key] ?? e.value;
  const isChanged = (e: TextEntry) => (saved[e.key] ?? e.value) !== e.value;
  const isDirty = (e: TextEntry) => drafts[e.key] !== undefined && drafts[e.key] !== (saved[e.key] ?? e.value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.section.toLowerCase().includes(q) ||
        (saved[e.key] ?? e.value).toLowerCase().includes(q),
    );
  }, [entries, query, saved]);

  const sections = useMemo(
    () => {
      const knownSections = TEXT_SECTIONS.filter((s) => filtered.some((e) => e.section === s));
      if (filtered.some((e) => e.section === 'Дополнительные тексты')) knownSections.push('Дополнительные тексты');
      return knownSections;
    },
    [filtered],
  );

  const save = async (entry: TextEntry, value: string) => {
    setSavingKey(entry.key);
    setError(null);
    try {
      await api.admin.updateText(entry.key, value);
      onSaved(entry.key, value);
      setDrafts((d) => {
        const next = { ...d };
        delete next[entry.key];
        return next;
      });
      setSavedKey(entry.key);
      setTimeout(() => setSavedKey((k) => (k === entry.key ? null : k)), 2000);
    } catch {
      setError(`Не удалось сохранить «${entry.label}». Попробуйте ещё раз.`);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div>
      <CertificateGallery texts={texts} onSaved={onSaved} />
      <DeliveryNoticePanel value={saved[DELIVERY_NOTICE_TEXT_KEY]} onSaved={onSaved} />
      <PromoBannerPanel value={saved[PROMO_BANNER_TEXT_KEY]} onSaved={onSaved} />
      <div className="card-m p-6 mb-4">
        <h3 className="t-h3 m-0">Тексты сайта</h3>
        <p className="t-body text-muted mt-3 m-0">
          Здесь меняются надписи на сайте: заголовки разделов, описания, контакты. Сохранённые
          изменения сразу видны при переходе на страницу сайта.
        </p>
        <div className="mt-4 rounded-xl border border-line p-4">
          <p className="t-body-sm text-muted m-0">
            Заголовки «Действие», «Показания», «Состав» и «Способ применения» меняются у каждого
            товара отдельно: «Товары» → «Ред.» → «Раскрывающиеся блоки карточки».
          </p>
          <button type="button" onClick={onOpenProducts} className="btn-m btn-m-outline btn-m-sm mt-3">
            Перейти к товарам
          </button>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по тексту или разделу…"
          className="field-m mt-5 max-w-[420px]"
        />
      </div>

      {error && <div className="card-m p-4 mb-4 text-accent t-body">{error}</div>}

      <div className="flex flex-col gap-3">
        {sections.map((section) => {
          const entries = filtered.filter((e) => e.section === section);
          const open = query.trim() ? true : openSection === section;
          const changedCount = entries.filter(isChanged).length;

          return (
            <div key={section} className="card-m overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenSection(open && !query.trim() ? null : section)}
                className="w-full flex items-center justify-between gap-4 p-5 text-left"
              >
                <span className="t-body font-medium text-ink">
                  {section}
                  <span className="text-muted"> · {entries.length}</span>
                  {changedCount > 0 && (
                    <span className="ml-3 rounded-full bg-primary/10 px-3 py-1 text-[13px] text-primary">
                      изменено: {changedCount}
                    </span>
                  )}
                </span>
                <span className="text-muted shrink-0">{open ? '−' : '+'}</span>
              </button>

              {open && (
                <div className="border-t border-line px-5 py-4 flex flex-col gap-5">
                  {entries.map((entry) => {
                    const value = currentValue(entry);
                    const dirty = isDirty(entry);
                    return (
                      <div key={entry.key}>
                        <div className="flex items-baseline justify-between gap-4">
                          <label className="t-body-sm text-muted" htmlFor={`text-${entry.key}`}>
                            {entry.label}
                          </label>
                          {isChanged(entry) && (
                            <button
                              type="button"
                              onClick={() => save(entry, entry.value)}
                              className="t-body-sm text-muted hover:text-primary shrink-0"
                              title="Вернуть текст, который был изначально"
                            >
                              вернуть исходный
                            </button>
                          )}
                        </div>

                        {entry.multiline ? (
                          <AutoResizeTextarea
                            id={`text-${entry.key}`}
                            value={value}
                            rows={3}
                            onChange={(e) => setDrafts((d) => ({ ...d, [entry.key]: e.target.value }))}
                            className="field-m mt-2 w-full"
                          />
                        ) : (
                          <input
                            id={`text-${entry.key}`}
                            type="text"
                            value={value}
                            onChange={(e) => setDrafts((d) => ({ ...d, [entry.key]: e.target.value }))}
                            className="field-m mt-2 w-full"
                          />
                        )}

                        <div className="mt-2 flex items-center gap-3 min-h-[32px]">
                          {dirty && (
                            <>
                              <button
                                type="button"
                                onClick={() => save(entry, value)}
                                disabled={savingKey === entry.key}
                                className="btn-m btn-m-primary btn-m-sm disabled:opacity-60"
                              >
                                {savingKey === entry.key ? 'Сохранение…' : 'Сохранить'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDrafts((d) => {
                                    const next = { ...d };
                                    delete next[entry.key];
                                    return next;
                                  })
                                }
                                className="t-body-sm text-muted hover:text-ink"
                              >
                                Отмена
                              </button>
                            </>
                          )}
                          {savedKey === entry.key && <span className="t-body-sm text-success">Сохранено</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {sections.length === 0 && (
          <div className="card-m p-12 text-center t-body text-muted">Ничего не найдено</div>
        )}
      </div>
    </div>
  );
}

function certificateImages(value: string | undefined) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
  } catch {
    return [];
  }
}

function CertificateGallery({ texts, onSaved }: { texts: SavedText[]; onSaved: (key: string, value: string) => void }) {
  const images = certificateImages(texts.find((text) => text.key === 'certificates.gallery')?.value);
  const [error, setError] = useState<string | null>(null);
  const save = async (next: string[]) => {
    setError(null);
    try {
      const value = JSON.stringify(next);
      await api.admin.updateText('certificates.gallery', value);
      onSaved('certificates.gallery', value);
    } catch {
      setError('Не удалось сохранить сертификаты');
    }
  };
  return (
    <div className="card-m p-6 mb-4">
      <h3 className="t-h3 m-0">Сертификаты</h3>
      <p className="t-body text-muted mt-3 m-0">Картинки показываются каруселью на странице «Сертификаты».</p>
      {error && <p className="t-body text-accent mt-3">{error}</p>}
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {images.map((src, index) => (
          <div key={`${src}-${index}`} className="rounded-xl border border-line p-3">
            <img src={src} alt="" className="h-40 w-full object-contain" />
            <div className="mt-3 flex gap-3">
              <button type="button" className="text-xs text-forest" onClick={() => { const next = [...images]; if (index === 0) return; [next[index - 1], next[index]] = [next[index], next[index - 1]]; void save(next); }}>Раньше</button>
              <button type="button" className="text-xs text-red-500" onClick={() => void save(images.filter((_, itemIndex) => itemIndex !== index))}>Удалить</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 max-w-md">
        <ImageUploadField label="Добавить сертификат" value="" onChange={(url) => { if (url) void save([...images, url]); }} hint="JPG, PNG или WEBP, до 8 МБ." />
      </div>
    </div>
  );
}
