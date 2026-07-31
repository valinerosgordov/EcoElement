import { Users, Dumbbell, HeartPulse, Briefcase, Plane, Sparkles } from 'lucide-react';
import { useText } from '../../store/useTextsStore';
import type { LucideIcon } from 'lucide-react';

interface AudienceItem {
  Icon: LucideIcon;
  label: string;
  description: string;
  /** На мобиле карточка занимает обе колонки (в mobile-фрейме ряды чередуются 2 + широкая). */
  mobileWide?: boolean;
  /** Порядок в мобильной раскладке макета; на lg+ порядок берётся из DOM. */
  mobileOrder: string;
}

const audiences: AudienceItem[] = [
  { Icon: Users,      label: 'Семьи',             description: 'Безопасно для всех возрастов',    mobileOrder: 'order-1' },
  { Icon: Dumbbell,   label: 'Спортсмены',        description: 'Восстановление после нагрузок',   mobileOrder: 'order-2' },
  { Icon: HeartPulse, label: 'Старшее поколение', description: 'Поддержка здоровья суставов',     mobileOrder: 'order-4' },
  { Icon: Briefcase,  label: 'Деловые люди',      description: 'Детокс и защита организма',       mobileOrder: 'order-5' },
  { Icon: Plane,      label: 'Путешественники',   description: 'Защита в любой точке мира',       mobileOrder: 'order-3', mobileWide: true },
  { Icon: Sparkles,   label: 'Женщины 45+',       description: 'Омоложение на клеточном уровне',  mobileOrder: 'order-6', mobileWide: true },
];

/** «Подходит каждому» — шесть градиентных карточек 296×176 (макет). */
export function AudienceSection() {
  const t = useText();

  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="px-1 lg:px-3">
        <span className="chip chip-ink">{t('home.audience.chip')}</span>
        <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
          {t('home.audience.title')}
        </h2>
        <p className="t-body mt-5 max-w-[460px]">
          {t('home.audience.description')}
        </p>

        <div className="mt-10 lg:mt-14 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-6">
          {audiences.map(({ Icon, label, description, mobileWide, mobileOrder }) => (
            <div
              key={label}
              className={`grad-card rounded-[12px] p-3 sm:p-6 text-white min-h-[134px] sm:min-h-[176px] flex flex-col ${mobileOrder} lg:order-none ${
                mobileWide ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Icon size={14} strokeWidth={1.8} />
              </span>
              <h3 className="text-white text-[20px] lg:text-[24px] leading-none m-0 mt-3 sm:mt-11">{label}</h3>
              <p className="t-body text-white m-0 mt-1.5 sm:mt-3">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
