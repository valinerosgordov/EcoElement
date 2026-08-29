import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Dumbbell, HeartPulse, Briefcase, Plane, Sparkles, ArrowRight } from 'lucide-react';
import { useText } from '../../store/useTextsStore';
import { api } from '../../services/api';
import type { AudienceCard } from '../../types';
import type { LucideIcon } from 'lucide-react';

interface AudienceItem {
  /** Совпадает с AudienceKeys на бэкенде — по нему подтягиваются товары. */
  key: string;
  Icon: LucideIcon;
  label: string;
  description: string;
  /** На мобиле карточка занимает обе колонки (в mobile-фрейме ряды чередуются 2 + широкая). */
  mobileWide?: boolean;
  /** Порядок в мобильной раскладке макета; на lg+ порядок берётся из DOM. */
  mobileOrder: string;
}

const audiences: AudienceItem[] = [
  { key: 'families',  Icon: Users,      label: 'Семьи',             description: 'Безопасно для всех возрастов',    mobileOrder: 'order-1' },
  { key: 'athletes',  Icon: Dumbbell,   label: 'Спортсмены',        description: 'Восстановление после нагрузок',   mobileOrder: 'order-2' },
  { key: 'seniors',   Icon: HeartPulse, label: 'Старшее поколение', description: 'Поддержка здоровья суставов',     mobileOrder: 'order-4' },
  { key: 'business',  Icon: Briefcase,  label: 'Деловые люди',      description: 'Детокс и защита организма',       mobileOrder: 'order-5' },
  { key: 'travelers', Icon: Plane,      label: 'Путешественники',   description: 'Защита в любой точке мира',       mobileOrder: 'order-3', mobileWide: true },
  { key: 'women45',   Icon: Sparkles,   label: 'Женщины 45+',       description: 'Омоложение на клеточном уровне',  mobileOrder: 'order-6', mobileWide: true },
];

/** «Подходит каждому» — шесть градиентных карточек; товары в них выбирает администратор. */
export function AudienceSection() {
  const t = useText();
  const [productsByKey, setProductsByKey] = useState<Record<string, AudienceCard['products']>>({});

  useEffect(() => {
    let cancelled = false;
    api.content.getAudience()
      .then((cards) => {
        if (cancelled) return;
        setProductsByKey(Object.fromEntries(cards.map((c) => [c.audienceKey, c.products])));
      })
      // Товары — дополнение к карточке: если не отдались, секция остаётся как была.
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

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

        <div className="mt-10 lg:mt-14 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-6 items-stretch">
          {audiences.map(({ key, Icon, label, description, mobileWide, mobileOrder }) => {
            const products = productsByKey[key] ?? [];

            return (
              <div
                key={key}
                className={`grad-card rounded-[12px] p-3 sm:p-6 text-white min-h-[134px] sm:min-h-[176px] flex flex-col ${mobileOrder} lg:order-none ${
                  mobileWide ? 'col-span-2 lg:col-span-1' : ''
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Icon size={14} strokeWidth={1.8} />
                </span>
                {/* Без товаров заголовок прижат к низу, как в макете; с товарами — распорка убирается. */}
                <h3
                  className={`text-white text-[20px] lg:text-[24px] leading-none m-0 ${
                    products.length > 0 ? 'mt-3 sm:mt-6' : 'mt-3 sm:mt-11'
                  }`}
                >
                  {label}
                </h3>
                <p className="t-body text-white m-0 mt-1.5 sm:mt-3">{description}</p>

                {products.length > 0 && (
                  <ul className="mt-3 sm:mt-4 flex list-none flex-col gap-1.5 border-t border-white/25 p-0 pt-3 sm:gap-2 sm:pt-4">
                    {products.map((product) => (
                      <li key={product.id} className="m-0">
                        <Link
                          to={`/products/${product.slug}`}
                          className="group flex items-start gap-1.5 text-[13px] leading-snug text-white no-underline hover:text-white sm:text-[15px]"
                        >
                          <ArrowRight
                            size={14}
                            className="mt-0.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                          />
                          <span className="underline decoration-white/40 underline-offset-2 group-hover:decoration-white">
                            {product.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
