import { Link } from 'react-router-dom';
import { useText } from '../store/useTextsStore';

export function ContactsPage() {
  const t = useText();
  return (
    <main className="min-h-screen bg-surface-soft pt-8 pb-16 lg:pt-12">
      <div className="shell">
        <nav className="t-body text-muted">
          <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
          <span className="mx-2">/</span><span className="text-subtle">Контакты</span>
        </nav>
        <h1 className="mt-8 mb-6" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>Связаться с нами</h1>
        <p className="t-body text-muted mb-8">Поможем с выбором продукта, доставкой и оплатой. Если вопрос о заказе, сообщите его номер.</p>
        <div className="card-m p-6 sm:p-8 space-y-6 max-w-3xl">
          <div>
            <h2 className="t-h3 mb-3">Телефон и почта</h2>
            <div className="flex flex-col gap-3 t-body">
              {['contacts.phone1', 'contacts.phone2'].map(key => (
                <a key={key} href={`tel:${t(key).replace(/[^+\d]/g, '')}`}>{t(key)}</a>
              ))}
              <a href={`mailto:${t('contacts.email')}`}>{t('contacts.email')}</a>
            </div>
          </div>
          <div><h2 className="t-h3 mb-3">Режим работы</h2><p className="t-body">{t('contacts.schedule1')}<br />{t('contacts.schedule2')}</p></div>
          <p className="t-body whitespace-pre-line">{t('contacts.addressMoscow')}</p>
        </div>
      </div>
    </main>
  );
}
