import { Link } from 'react-router-dom';
import { Send, MessageCircle, Instagram } from 'lucide-react';

const cols: { title: string; links: [string, string][] }[] = [
  {
    title: 'Продукция',
    links: [
      ['Энтеросорбенты', '/products'],
      ['Гели и спреи', '/products'],
      ['Косметика', '/products'],
      ['Здоровое питание', '/products'],
    ],
  },
  {
    title: 'Поддержка',
    links: [
      ['Блог', '/blog'],
      ['Для врачей', '/doctors'],
      ['Доставка', '/delivery'],
      ['Отзывы', '/reviews'],
    ],
  },
  {
    title: 'Правовая информация',
    links: [
      ['Политика конфиденциальности', '/legal/privacy'],
      ['Согласие на обработку персональных данных', '/legal/consent'],
      ['Публичная оферта', '/legal/offer'],
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-line bg-surface-soft">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Giant brand wordmark */}
        <div
          aria-hidden="true"
          className="select-none font-display font-extrabold leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-primary to-primary-light pt-14 pb-8"
          style={{ fontSize: 'clamp(3rem, 13vw, 11rem)' }}
        >
          ECO-ELEMENT
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-8 gap-y-12 pb-16">
          {/* Brand blurb */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2 flex flex-col gap-5">
            <span className="font-display text-lg font-bold uppercase tracking-wide text-accent">ECO-ELEMENT</span>
            <p className="text-muted text-[13px] leading-relaxed max-w-xs">
              Разработка и производство высокоэффективных биологически активных комплексов на основе
              супрамолекулярных комплексов хитозана. Сибирское качество в каждой молекуле.
            </p>
            <div className="flex gap-3">
              {[
                { Icon: Send, href: 'https://t.me/', label: 'Telegram' },
                { Icon: MessageCircle, href: 'https://wa.me/', label: 'WhatsApp' },
                { Icon: Instagram, href: 'https://instagram.com/', label: 'Instagram' },
              ].map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-primary bg-primary/8 hover:bg-primary hover:text-white transition-colors"
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {cols.map(({ title, links }) => (
            <div key={title} className={title === 'Правовая информация' ? 'col-span-2 md:col-span-1' : ''}>
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink mb-4">{title}</div>
              <ul className="list-none p-0 flex flex-col gap-2.5">
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href} className="no-underline text-muted text-[13px] leading-snug hover:text-accent transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contacts */}
          <div className="col-span-2 md:col-span-3 lg:col-span-5 border-t border-line pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink mb-3">Представитель в Москве</div>
              <p className="text-muted text-[13px] leading-relaxed">Окружной проезд 15к2</p>
            </div>
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink mb-3">Производство</div>
              <p className="text-muted text-[13px] leading-relaxed">
                Изготовитель: Новосибирск,<br />Фабричная 55, оф. 813<br />Производство: Новосибирск, Северная 4
              </p>
            </div>
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink mb-3">Режим работы</div>
              <p className="text-muted text-[13px] leading-relaxed">Пн–Пт: 10:00–19:00<br />Сб–Вс: выходной</p>
            </div>
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink mb-3">Контакты</div>
              <p className="text-muted text-[13px] leading-relaxed">
                <a href="tel:+79853949091" className="no-underline text-muted hover:text-accent">+7 (985) 394-90-91</a><br />
                <a href="tel:+79858770058" className="no-underline text-muted hover:text-accent">+7 (985) 877-00-58</a><br />
                <a href="mailto:ecoelement@inbox.ru" className="no-underline text-muted hover:text-accent">ecoelement@inbox.ru</a>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-line py-6 text-subtle text-[12px]">
          © {new Date().getFullYear()} ООО «ЭКО-ЭЛЕМЕНТ». Все права защищены.
        </div>
      </div>
    </footer>
  );
}
