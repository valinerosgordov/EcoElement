import { Link } from 'react-router-dom';

const links = [
  { label: 'Каталог', href: '/products' },
  { label: 'Технология', href: '/technology' },
  { label: 'Отзывы', href: '/reviews' },
  { label: 'Доставка и оплата', href: '/delivery' },
];

export function Footer() {
  return (
    <footer className="bg-charcoal text-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          <div>
            <span className="text-lg font-heading font-bold">EcoElement</span>
            <p className="text-white/40 text-[13px] leading-relaxed mt-3 max-w-[260px]">
              Фармацевтическая компания из Новосибирска. Препараты на основе хитозана
              с трансдермальной системой доставки.
            </p>
          </div>

          <div>
            <p className="text-[12px] font-semibold tracking-wide text-white/30 mb-4">Разделы</p>
            <ul className="space-y-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-white/50 hover:text-white transition-colors text-[13px] no-underline">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[12px] font-semibold tracking-wide text-white/30 mb-4">Контакты</p>
            <div className="space-y-2 text-[13px]">
              <a href="tel:+79853949091" className="block text-white/50 hover:text-white no-underline">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="block text-white/50 hover:text-white no-underline">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="block text-white/50 hover:text-white no-underline">ecoelement@inbox.ru</a>
              <p className="text-white/25 text-[12px] pt-1">Пн–Пт 10:00–19:00</p>
            </div>
          </div>

          <div>
            <p className="text-[12px] font-semibold tracking-wide text-white/30 mb-4">Мы в соцсетях</p>
            <div className="flex gap-2.5">
              <a href="#" className="w-8 h-8 rounded-md bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/40 hover:text-white transition-all" aria-label="Telegram">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" /></svg>
              </a>
              <a href="#" className="w-8 h-8 rounded-md bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/40 hover:text-white transition-all" aria-label="VK">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.77 13.25h-1.37c-.52 0-.68-.42-1.6-1.36-.81-.78-1.16-.88-1.36-.88-.28 0-.36.08-.36.46v1.24c0 .33-.1.52-1 .52-1.47 0-3.1-.89-4.25-2.56C4.56 10.81 4.1 9.2 4.1 8.88c0-.2.08-.38.46-.38h1.37c.34 0 .47.16.6.52.66 1.9 1.77 3.57 2.22 3.57.17 0 .25-.08.25-.51V10.3c-.05-.88-.52-.95-.52-1.27 0-.16.13-.32.34-.32h2.16c.29 0 .39.16.39.5v2.67c0 .29.13.39.21.39.17 0 .32-.1.63-.42.98-1.1 1.68-2.78 1.68-2.78.09-.2.25-.38.59-.38h1.37c.41 0 .5.21.41.5-.17.84-1.87 3.2-1.87 3.2-.15.24-.2.35 0 .62.15.2.63.62.96 1 .65.7 1.15 1.3 1.28 1.71.15.41-.07.62-.48.62z" /></svg>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/8 flex flex-col md:flex-row justify-between gap-2">
          <p className="text-white/20 text-[12px]">&copy; {new Date().getFullYear()} ООО «ЭкоЭлемент». Все права защищены.</p>
          <p className="text-white/20 text-[12px]">Продукция не является лекарственным средством</p>
        </div>
      </div>
    </footer>
  );
}
