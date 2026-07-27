import { Users, Dumbbell, HeartPulse, Briefcase, Plane, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface AudienceItem {
  Icon: LucideIcon;
  label: string;
  description: string;
}

const audiences: AudienceItem[] = [
  { Icon: Users,      label: 'Семьи',             description: 'Безопасно для всех возрастов' },
  { Icon: Dumbbell,   label: 'Спортсмены',        description: 'Восстановление после нагрузок' },
  { Icon: HeartPulse, label: 'Старшее поколение', description: 'Поддержка здоровья суставов' },
  { Icon: Briefcase,  label: 'Деловые люди',      description: 'Детокс и защита организма' },
  { Icon: Plane,      label: 'Путешественники',   description: 'Защита в любой точке мира' },
  { Icon: Sparkles,   label: 'Женщины 45+',       description: 'Омоложение на клеточном уровне' },
];

/** «Подходит каждому» — шесть градиентных карточек 296×176 (макет). */
export function AudienceSection() {
  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="px-1 lg:px-3">
        <span className="chip chip-ink">Для кого</span>
        <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
          Подходит каждому
        </h2>
        <p className="t-body mt-5 max-w-[460px]">
          Наши продукты созданы для людей, которые заботятся о своём здоровье и красоте
        </p>

        <div className="mt-10 lg:mt-14 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-6">
          {audiences.map(({ Icon, label, description }) => (
            <div key={label} className="grad-card rounded-[12px] p-3 sm:p-6 text-white min-h-[134px] sm:min-h-[176px] flex flex-col">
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
