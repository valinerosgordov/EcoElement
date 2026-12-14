import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { PROMO_BANNER_TEXT_KEY, type PromoBannerContent } from '../../content/promoBanner';
import { ImageUploadField } from './AdminBlogPanel';

const EMPTY_BANNER: PromoBannerContent = {
  desktopImageUrl: '', mobileImageUrl: '', title: '', description: '', buttonText: '', href: '',
  isActive: false, startsAt: '', endsAt: '',
};

function parseBanner(value?: string): PromoBannerContent {
  if (!value) return EMPTY_BANNER;
  try {
    const parsed = JSON.parse(value) as Partial<PromoBannerContent>;
    return {
      ...EMPTY_BANNER,
      ...parsed,
      desktopImageUrl: typeof parsed.desktopImageUrl === 'string' ? parsed.desktopImageUrl : '',
      mobileImageUrl: typeof parsed.mobileImageUrl === 'string' ? parsed.mobileImageUrl : '',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      description: typeof parsed.description === 'string' ? parsed.description : '',
      buttonText: typeof parsed.buttonText === 'string' ? parsed.buttonText : '',
      href: typeof parsed.href === 'string' ? parsed.href : '',
      isActive: parsed.isActive === true,
      startsAt: typeof parsed.startsAt === 'string' ? parsed.startsAt : '',
      endsAt: typeof parsed.endsAt === 'string' ? parsed.endsAt : '',
    };
  } catch {
    return EMPTY_BANNER;
  }
}

function validHref(href: string) {
  return href.startsWith('/') && !href.startsWith('//') || href.startsWith('https://');
}

export function PromoBannerPanel({ value, onSaved }: { value?: string; onSaved: (key: string, value: string) => void }) {
  const [draft, setDraft] = useState(() => parseBanner(value));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => setDraft(parseBanner(value)), [value]);

  const update = <K extends keyof PromoBannerContent>(key: K, field: PromoBannerContent[K]) => {
    setSaved(false);
    setDraft((current) => ({ ...current, [key]: field }));
  };

  const save = async () => {
    setError('');
    setSaved(false);
    if (draft.isActive && (!draft.desktopImageUrl || !draft.mobileImageUrl || !draft.title.trim())) {
      setError('Для включения баннера загрузите обе версии изображения и заполните заголовок.');
      return;
    }
    if (draft.buttonText.trim() && (!draft.href.trim() || !validHref(draft.href.trim()))) {
      setError('Для кнопки укажите внутренний адрес сайта (например, /products) или ссылку https://.');
      return;
    }
    if (draft.startsAt && draft.endsAt && draft.startsAt > draft.endsAt) {
      setError('Дата окончания не может быть раньше даты начала.');
      return;
    }

    setSaving(true);
    try {
      const value = JSON.stringify(draft);
      await api.admin.updateText(PROMO_BANNER_TEXT_KEY, value);
      onSaved(PROMO_BANNER_TEXT_KEY, value);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Не удалось сохранить баннер.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card-m mb-4 p-6" aria-labelledby="promo-banner-heading">
      <h3 id="promo-banner-heading" className="t-h3 m-0">Баннер акции на главной</h3>
      <p className="t-body text-muted mt-3 m-0">
        Баннер появится вторым блоком главной страницы, сразу после первого экрана. На компьютере и телефоне используются отдельные изображения.
      </p>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="mt-4 text-sm text-green-700">Настройки баннера сохранены.</p>}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ImageUploadField
          label="Изображение для компьютера"
          value={draft.desktopImageUrl}
          onChange={(url) => update('desktopImageUrl', url)}
          hint="Рекомендуемый размер 2400 × 800 px. Оставьте свободное место под текст и кнопку. JPG, PNG или WEBP, до 8 МБ."
        />
        <ImageUploadField
          label="Изображение для телефона"
          value={draft.mobileImageUrl}
          onChange={(url) => update('mobileImageUrl', url)}
          hint="Рекомендуемый размер 900 × 1100 px. Подготовьте вертикальную композицию. JPG, PNG или WEBP, до 8 МБ."
        />
      </div>

      {(draft.desktopImageUrl || draft.mobileImageUrl) && (
        <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
          {draft.desktopImageUrl && <div><p className="mb-2 text-sm text-muted">Предпросмотр на компьютере</p><img src={draft.desktopImageUrl} alt="Предпросмотр баннера для компьютера" className="aspect-[3/1] w-full rounded-xl object-cover" /></div>}
          {draft.mobileImageUrl && <div><p className="mb-2 text-sm text-muted">Предпросмотр на телефоне</p><img src={draft.mobileImageUrl} alt="Предпросмотр баннера для телефона" className="mx-auto aspect-[9/11] w-full rounded-xl object-cover" /></div>}
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="block text-sm text-charcoal">
          Заголовок
          <input value={draft.title} onChange={(e) => update('title', e.target.value)} maxLength={120} className="field-m mt-1" placeholder="Например: Весенняя акция" />
        </label>
        <label className="block text-sm text-charcoal">
          Текст под заголовком
          <input value={draft.description} onChange={(e) => update('description', e.target.value)} maxLength={240} className="field-m mt-1" placeholder="Коротко расскажите об акции" />
        </label>
        <label className="block text-sm text-charcoal">
          Текст кнопки
          <input value={draft.buttonText} onChange={(e) => update('buttonText', e.target.value)} maxLength={40} className="field-m mt-1" placeholder="Выбрать товары" />
        </label>
        <label className="block text-sm text-charcoal">
          Ссылка кнопки
          <input value={draft.href} onChange={(e) => update('href', e.target.value)} className="field-m mt-1" placeholder="/products?category=promotions" />
        </label>
        <label className="block text-sm text-charcoal">
          Показывать с
          <input type="date" value={draft.startsAt} onChange={(e) => update('startsAt', e.target.value)} className="field-m mt-1" />
        </label>
        <label className="block text-sm text-charcoal">
          Показывать до
          <input type="date" value={draft.endsAt} onChange={(e) => update('endsAt', e.target.value)} className="field-m mt-1" />
        </label>
      </div>

      <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm text-charcoal">
        <input type="checkbox" checked={draft.isActive} onChange={(e) => update('isActive', e.target.checked)} className="h-4 w-4 accent-primary" />
        Показывать баннер на сайте
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Сохраняем…' : 'Сохранить баннер'}
        </Button>
        {draft.href && validHref(draft.href) && draft.buttonText && (
          <span className="text-xs text-muted">Кнопка ведёт на {draft.href.startsWith('/') ? <Link to={draft.href} className="underline">{draft.href}</Link> : draft.href}</span>
        )}
      </div>
    </section>
  );
}
