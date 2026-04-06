import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-primary-dark text-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          <div>
            <p className="text-lg font-bold mb-3">EcoElement</p>
            <p className="text-white/50 text-[13px] leading-relaxed max-w-[250px]">
              Фармацевтическая компания, Новосибирск. Хитозановые препараты с трансдермальной доставкой.
            </p>
          </div>
          <div>
            <p className="text-[12px] font-semibold text-white/40 mb-3">Разделы</p>
            <ul className="space-y-2">
              {[['Каталог','/products'],['Технология','/technology'],['Отзывы','/reviews'],['Доставка','/delivery']].map(([l,h]) => (
                <li key={h}><Link to={h} className="text-white/60 hover:text-white text-[13px] no-underline transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[12px] font-semibold text-white/40 mb-3">Контакты</p>
            <div className="space-y-1.5 text-[13px]">
              <a href="tel:+79853949091" className="block text-white/60 hover:text-white no-underline">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="block text-white/60 hover:text-white no-underline">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="block text-white/60 hover:text-white no-underline">ecoelement@inbox.ru</a>
            </div>
          </div>
          <div>
            <p className="text-[12px] font-semibold text-white/40 mb-3">Документы</p>
            <p className="text-white/50 text-[12px] leading-relaxed">
              Продукция не является лекарственным средством. Сертификаты GMP, ISO.
            </p>
          </div>
        </div>
        <div className="pt-6 border-t border-white/10 text-center">
          <p className="text-white/30 text-[12px]">&copy; {new Date().getFullYear()} ООО «ЭкоЭлемент». Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
