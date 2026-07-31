import { Link } from 'react-router-dom';
import { Send, MessageCircle, Instagram } from 'lucide-react';
import { useText } from '../../store/useTextsStore';

const productLinks: [string, string][] = [
  ['Энтеросорбенты',   '/products'],
  ['Гели и спреи',     '/products'],
  ['Косметика',        '/products'],
  ['Здоровое питание', '/products'],
];

const supportLinks: [string, string][] = [
  ['Блог',       '/blog'],
  ['Для врачей', '/doctors'],
  ['Доставка',   '/delivery'],
  ['Отзывы',     '/reviews'],
];

const legalLinks: [string, string][] = [
  ['Политика конфиденциальности',              '/legal/privacy'],
  ['Согласие на обработку персональных данных', '/legal/consent'],
  ['Публичная оферта',                          '/legal/offer'],
];

/** Футер по макету: крупный логотип-обрезка, 4 колонки, контакты справа. */
export function Footer() {
  const t = useText();

  return (
    <footer className="relative z-10 bg-surface-soft pt-6">
      {/* Крупный логотип — обрезанные буквы во всю ширину */}
      <div className="shell overflow-hidden" aria-hidden="true">
        <img
          src="/images/footer-wordmark.svg"
          alt=""
          className="w-full h-auto select-none pointer-events-none"
        />
      </div>

      <div className="shell pt-10 lg:pt-12 pb-10">
        {/* Мобильный порядок по mobile-фрейму: Продукция+Поддержка (2 колонки) → Контакты →
            Правовая информация → печать с описанием. На lg+ — сетка макета в 4 колонки. */}
        <div className="grid grid-cols-2 lg:grid-cols-[1.15fr_.85fr_.85fr_1fr] gap-x-10 gap-y-12">

          {/* О компании */}
          <div className="order-5 col-span-2 flex flex-col gap-8 lg:order-none lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:row-span-2">
            <img src="/images/seal-doctor-eco.png" alt="DOCTOR ECO" className="w-[120px] h-auto" />
            <p className="t-body text-subtle max-w-[416px]">
              {t('footer.about')}
            </p>
          </div>

          {/* Продукция */}
          <div className="order-1 lg:order-none lg:col-start-2 lg:row-start-1">
            <h3 className="t-h3 mb-6">Продукция</h3>
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {productLinks.map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="no-underline t-body hover:text-primary transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Поддержка */}
          <div className="order-2 lg:order-none lg:col-start-3 lg:row-start-1">
            <h3 className="t-h3 mb-6">Поддержка</h3>
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {supportLinks.map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="no-underline t-body hover:text-primary transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Правовая информация */}
          <div className="order-4 col-span-2 lg:order-none lg:col-span-2 lg:col-start-2 lg:row-start-2">
            <h3 className="t-h3 mb-6">Правовая информация</h3>
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {legalLinks.map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="no-underline t-body text-subtle hover:text-primary transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Контакты */}
          <div className="order-3 col-span-2 lg:order-none lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:row-span-2">
            <h3 className="t-h3 mb-6">Контакты</h3>
            <div className="flex flex-col gap-6 font-display font-medium text-[16px] lg:text-[22px] leading-[1.25] text-muted">
              <p className="m-0 whitespace-pre-line">{t('contacts.addressMoscow')}</p>
              <p className="m-0 whitespace-pre-line">{t('contacts.addressManufacturer')}</p>
              <p className="m-0 whitespace-pre-line">{t('contacts.addressProduction')}</p>
            </div>

            <div className="mt-8 t-body flex flex-col gap-1">
              <span>{t('contacts.schedule1')}</span>
              <span>{t('contacts.schedule2')}</span>
            </div>

            <div className="mt-6 t-body flex flex-col gap-2">
              <a href={`tel:${t('contacts.phone1').replace(/[^+\d]/g, '')}`} className="no-underline text-muted hover:text-primary transition-colors">{t('contacts.phone1')}</a>
              <a href={`tel:${t('contacts.phone2').replace(/[^+\d]/g, '')}`} className="no-underline text-muted hover:text-primary transition-colors">{t('contacts.phone2')}</a>
              <a href={`mailto:${t('contacts.email')}`} className="no-underline text-muted hover:text-primary transition-colors">{t('contacts.email')}</a>
            </div>

            <div className="mt-6 flex gap-4">
              {[
                { Icon: Send,          href: 'https://t.me/',        label: 'Telegram' },
                { Icon: MessageCircle, href: 'https://wa.me/',       label: 'WhatsApp' },
                { Icon: Instagram,     href: 'https://instagram.com/', label: 'Instagram' },
              ].map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-primary hover:text-primary-dark transition-colors"
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 t-body text-subtle">
          © {new Date().getFullYear()} <span className="whitespace-pre-line">{t('footer.copyright')}</span>
        </div>
      </div>
    </footer>
  );
}
