import { Link } from 'react-router-dom';

const sections = [
  {
    title: 'Разделы',
    links: [
      ['Каталог', '/products'],
      ['Технология', '/technology'],
      ['Отзывы', '/reviews'],
      ['Доставка', '/delivery'],
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-mint-darker text-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          <div>
            <p className="font-display text-[18px] font-medium tracking-tight mb-4">EcoElement</p>
            <p className="text-white/55 text-[13px] leading-relaxed max-w-[260px]">
              Фармацевтическая компания, Новосибирск. Хитозановые препараты с трансдермальной доставкой.
            </p>
          </div>

          {sections.map((s) => (
            <div key={s.title}>
              <p className="text-[11px] font-medium text-white/45 tracking-[0.18em] uppercase mb-4">{s.title}</p>
              <ul className="space-y-2.5">
                {s.links.map(([label, href]) => (
                  <li key={href}>
                    <Link to={href} className="text-white/70 hover:text-white text-[13px] no-underline transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="text-[11px] font-medium text-white/45 tracking-[0.18em] uppercase mb-4">Контакты</p>
            <div className="space-y-2 text-[13px]">
              <a href="tel:+79853949091" className="block text-white/70 hover:text-white no-underline tabular-nums">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="block text-white/70 hover:text-white no-underline tabular-nums">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="block text-white/70 hover:text-white no-underline">ecoelement@inbox.ru</a>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium text-white/45 tracking-[0.18em] uppercase mb-4">Документы</p>
            <p className="text-white/55 text-[12px] leading-relaxed">
              Продукция не является лекарственным средством. Сертификаты GMP, ISO.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-white/12 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-white/40 text-[12px]">© {new Date().getFullYear()} ООО «ЭкоЭлемент». Все права защищены.</p>
          <p className="text-white/30 text-[11px] tracking-[0.14em] uppercase">Made in Novosibirsk</p>
        </div>
      </div>
    </footer>
  );
}
