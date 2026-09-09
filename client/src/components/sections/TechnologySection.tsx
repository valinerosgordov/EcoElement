import { Link } from 'react-router-dom';
import { ShieldCheck, FlaskConical, FileCheck, Award } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useText } from '../../store/useTextsStore';

const steps = [
  {
    num: '01',
    title: 'Хитозановая основа',
    text: 'Биосовместимый полимер из панциря Красного Камчатского краба. Сорбирует токсины, стимулирует регенерацию.',
  },
  {
    num: '02',
    title: 'Трансдермальная доставка',
    text: 'Активные вещества проникают через кожный барьер в ткани — без потерь при переваривании.',
  },
  {
    num: '03',
    title: 'Научная валидация',
    text: 'Формулы разработаны и протестированы учёными Сибирского отделения Российской академии наук.',
  },
];

const certificates: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: ShieldCheck,  title: 'Сертификат GMP',    text: 'Производство соответствует международным стандартам качества' },
  { Icon: FlaskConical, title: 'Заключение СО РАН',  text: 'Эффективность и безопасность подтверждены научными исследованиями' },
  { Icon: FileCheck,    title: 'ТР ТС соответствие', text: 'Продукция соответствует техническому регламенту Таможенного союза' },
  { Icon: Award,        title: 'Стандарт ISO 9001',  text: 'Система качества сертифицирована по международному стандарту' },
];

/** Большой блок макета: технология → сертификаты → карточка-призыв с гелем. */
export function TechnologySection() {
  const t = useText();
  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="block-card">
        <img src="/images/solutions-bg.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 grad-deep" />

        <div className="relative p-5 sm:p-8 lg:p-12 text-white">
          {/* Технология */}
          <span className="chip chip-light">{t('home.technology.chip')}</span>
          <h2 className="text-white mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
            Как работают наши формулы
          </h2>

          <div className="mt-10 lg:mt-12 grid grid-cols-1 md:grid-cols-3 gap-x-16 gap-y-10">
            {steps.map(({ num, title, text }) => (
              <div key={num}>
                <div className="flex items-center gap-4">
                  <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center text-[12px] leading-none">✳</span>
                  <span className="h-px flex-1 bg-white/30" />
                </div>
                <div className="font-display font-semibold text-white text-[44px] lg:text-[72px] leading-none mt-8">{num}</div>
                <h3 className="text-white text-[20px] lg:text-[32px] leading-none mt-6 m-0">{title}</h3>
                <p className="t-body text-white/90 mt-5 m-0">{text}</p>
              </div>
            ))}
          </div>

          {/* Сертификаты */}
          <div className="mt-16 lg:mt-24">
            <span className="chip chip-light">{t('home.certificates.chip')}</span>
            <h2 className="text-white mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              Качество подтверждено
            </h2>
            <p className="text-white mt-6 m-0 max-w-[480px] text-[17px] lg:text-[22px] leading-[1.35]">
              Все наши продукты прошли сертификацию и клинические испытания
            </p>

            <div className="mt-10 lg:mt-12 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              {certificates.map(({ Icon, title, text }) => (
                <div key={title} className="rounded-[12px] border border-white/35 p-6 min-h-[176px] flex flex-col">
                  <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                    <Icon size={14} strokeWidth={1.8} />
                  </span>
                  <h3 className="text-white text-[20px] lg:text-[24px] leading-none m-0 mt-11">{title}</h3>
                  <p className="t-body text-white/90 m-0 mt-3">{text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Карточка-призыв с гелем — светлая панель только с lg; на мобиле белый текст на градиенте секции */}
          <div className="mt-14 lg:mt-20 relative rounded-[24px] overflow-hidden">
            <img
              src="/images/cta-gel.jpg"
              alt="Гель-бальзам для мышц и суставов"
              className="hidden lg:block absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div className="hidden lg:block absolute inset-0" style={{ background: 'linear-gradient(100deg, #fff 0%, rgba(255,255,255,0) 62%)' }} />

            <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 p-0 lg:p-12 lg:min-h-[720px]">
              <div className="flex flex-col">
                <span className="chip self-start text-white/75 lg:text-subtle">{t('home.cta.chip')}</span>
                <h2 className="mt-4 lg:mt-6 m-0 text-white lg:text-muted" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>
                  Начните<br />трансформацию сегодня
                </h2>
                <p className="t-body mt-6 max-w-[604px] text-white lg:text-muted">
                  Выберите интеллектуальный продукт, созданный в сердце российской науки, —
                  и почувствуйте разницу уже с первого курса.
                </p>
                <div className="mt-8">
                  <Link to="/products" className="btn-m btn-m-primary w-full sm:w-auto">Перейти в каталог</Link>
                </div>
              </div>

              <div className="hidden lg:flex flex-col items-end justify-between gap-8">
                <span className="rounded-[12px] bg-surface-tint/80 backdrop-blur-sm px-4 py-3 lg:px-5 lg:py-5 font-display font-semibold text-muted text-[15px] lg:text-[32px] leading-none text-right">
                  Гель-бальзам для мышц и суставов
                </span>
                <Link to="/products/gel-balzam" className="btn-m btn-m-red btn-m-sm">Подробнее</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
