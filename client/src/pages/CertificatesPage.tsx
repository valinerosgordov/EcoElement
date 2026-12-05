import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useText } from '../store/useTextsStore';

export function CertificatesPage() {
  const t = useText();
  const images = useMemo(() => {
    try {
      const parsed = JSON.parse(t('certificates.gallery', '[]'));
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
    } catch {
      return [];
    }
  }, [t]);
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-8 lg:pt-12 pb-16">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2">/</span>
            <span className="text-subtle">Сертификаты</span>
          </nav>
          <h1 className="t-h1 mt-8">Сертификаты</h1>
          <p className="t-body text-muted mt-4 max-w-2xl">Документы, подтверждающие качество продукции EcoElement.</p>
          {images.length === 0 ? (
            <p className="t-body text-muted mt-10">Сертификаты скоро появятся здесь.</p>
          ) : (
            <div className="mt-10">
              <div className="bg-white rounded-2xl border border-line p-4 md:p-8">
                <img src={current} alt={`Сертификат ${index + 1}`} className="mx-auto max-h-[70vh] w-auto object-contain" />
              </div>
              {images.length > 1 && (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button type="button" className="btn-m btn-m-outline" onClick={() => setIndex((value) => (value - 1 + images.length) % images.length)}>Назад</button>
                  <p className="t-body text-muted m-0">{index + 1} / {images.length}</p>
                  <button type="button" className="btn-m btn-m-outline" onClick={() => setIndex((value) => (value + 1) % images.length)}>Дальше</button>
                </div>
              )}
              {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto">
                  {images.map((src, itemIndex) => (
                    <button key={src} type="button" onClick={() => setIndex(itemIndex)} className={`shrink-0 rounded-xl border p-1 ${itemIndex === index ? 'border-primary' : 'border-line'}`}>
                      <img src={src} alt="" className="h-20 w-16 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
