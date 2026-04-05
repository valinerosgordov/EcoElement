import { Link } from 'react-router-dom';

const links = [
  { label: 'Продукция', href: '/products' },
  { label: 'Технология', href: '/technology' },
  { label: 'Отзывы', href: '/reviews' },
  { label: 'Доставка', href: '/delivery' },
];

export function Footer() {
  return (
    <footer className="bg-charcoal">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 pt-20 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand */}
          <div className="lg:col-span-1">
            <span className="text-2xl font-heading text-white">
              Eco<span className="italic text-accent-light">Element</span>
            </span>
            <p className="text-white/35 text-sm leading-relaxed mt-5 max-w-xs">
              Интеллектуальные препараты нового поколения на основе хитозана
              с трансдермальной системой доставки.
            </p>
          </div>

          {/* Nav */}
          <div>
            <h4 className="text-[11px] font-body font-semibold tracking-[0.2em] uppercase text-white/30 mb-6">Навигация</h4>
            <ul className="space-y-3">
              {links.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-white/50 hover:text-white transition-colors text-sm no-underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacts */}
          <div>
            <h4 className="text-[11px] font-body font-semibold tracking-[0.2em] uppercase text-white/30 mb-6">Контакты</h4>
            <div className="space-y-3 text-sm">
              <a href="tel:+79853949091" className="block text-white/50 hover:text-white no-underline transition-colors">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="block text-white/50 hover:text-white no-underline transition-colors">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="block text-white/50 hover:text-white no-underline transition-colors">ecoelement@inbox.ru</a>
              <p className="text-white/20 text-xs pt-1">Пн–Пт: 10:00–19:00</p>
            </div>
          </div>

          {/* Social */}
          <div>
            <h4 className="text-[11px] font-body font-semibold tracking-[0.2em] uppercase text-white/30 mb-6">Мы в соцсетях</h4>
            <div className="flex gap-3">
              {[
                { label: 'Telegram', d: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z' },
                { label: 'VK', d: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.77 13.25h-1.37c-.52 0-.68-.42-1.6-1.36-.81-.78-1.16-.88-1.36-.88-.28 0-.36.08-.36.46v1.24c0 .33-.1.52-1 .52-1.47 0-3.1-.89-4.25-2.56C4.56 10.81 4.1 9.2 4.1 8.88c0-.2.08-.38.46-.38h1.37c.34 0 .47.16.6.52.66 1.9 1.77 3.57 2.22 3.57.17 0 .25-.08.25-.51V10.3c-.05-.88-.52-.95-.52-1.27 0-.16.13-.32.34-.32h2.16c.29 0 .39.16.39.5v2.67c0 .29.13.39.21.39.17 0 .32-.1.63-.42.98-1.1 1.68-2.78 1.68-2.78.09-.2.25-.38.59-.38h1.37c.41 0 .5.21.41.5-.17.84-1.87 3.2-1.87 3.2-.15.24-.2.35 0 .62.15.2.63.62.96 1 .65.7 1.15 1.3 1.28 1.71.15.41-.07.62-.48.62z' },
              ].map((s) => (
                <a key={s.label} href="#" className="w-10 h-10 rounded-full bg-white/5 hover:bg-accent/20 hover:text-accent-light text-white/40 flex items-center justify-center transition-all duration-300" aria-label={s.label}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d={s.d} /></svg>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/6 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-white/20 text-xs">&copy; {new Date().getFullYear()} EcoElement. Все права защищены.</p>
          <p className="text-white/20 text-xs">Продукция не является лекарственным средством.</p>
        </div>
      </div>
    </footer>
  );
}
