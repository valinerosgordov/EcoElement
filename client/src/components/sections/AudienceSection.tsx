import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Users, Dumbbell, HeartPulse, Briefcase, Plane, Sparkles, ChevronDown } from 'lucide-react';
import { useText } from '../../store/useTextsStore';
import { api } from '../../services/api';
import { ProductCardV2 } from '../product/ProductCardV2';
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

/**
 * «Подходит каждому» — шесть градиентных карточек; карточка с товарами
 * раскрывает под сеткой ленту этих товаров. Состав ленты задаёт администратор.
 */
export function AudienceSection() {
  const t = useText();
  const [productsByKey, setProductsByKey] = useState<Record<string, AudienceCard['products']>>({});
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.content.getAudience()
      .then((cards) => {
        if (cancelled) return;
        setProductsByKey(Object.fromEntries(cards.map((c) => [c.audienceKey, c.products])));
      })
      // Лента — дополнение к секции: не отдалась, значит карточки просто не раскрываются.
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const open = openKey ? audiences.find((a) => a.key === openKey) : undefined;
  const openProducts = openKey ? productsByKey[openKey] ?? [] : [];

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
          {audiences.map(({ key, Icon, label, description, mobileWide, mobileOrder }) => {
            const count = (productsByKey[key] ?? []).length;
            const isOpen = openKey === key;
            const layout = `grad-card rounded-[12px] p-3 sm:p-6 text-white min-h-[134px] sm:min-h-[176px] flex flex-col text-left ${mobileOrder} lg:order-none ${
              mobileWide ? 'col-span-2 lg:col-span-1' : ''
            }`;

            const body = (
              <>
                <span className="flex items-center justify-between gap-2">
                  <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <Icon size={14} strokeWidth={1.8} />
                  </span>
                  {count > 0 && (
                    <ChevronDown
                      size={18}
                      className={`shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  )}
                </span>
                <h3 className="text-white text-[20px] lg:text-[24px] leading-none m-0 mt-3 sm:mt-11">{label}</h3>
                <p className="t-body text-white m-0 mt-1.5 sm:mt-3">{description}</p>
              </>
            );

            // Карточка без товаров остаётся обычным блоком — как в макете, без курсора и фокуса.
            if (count === 0) {
              return <div key={key} className={layout}>{body}</div>;
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => setOpenKey(isOpen ? null : key)}
                aria-expanded={isOpen}
                aria-controls="audience-products"
                className={`${layout} cursor-pointer transition-shadow duration-300 hover:shadow-[0_18px_35px_-18px_rgba(46,60,86,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                  isOpen ? 'ring-2 ring-white/80' : ''
                }`}
              >
                {body}
              </button>
            );
          })}
        </div>

        <AnimatePresence initial={false} mode="wait">
          {open && openProducts.length > 0 && (
            <motion.div
              id="audience-products"
              key={open.key}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="pt-8 lg:pt-12">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="font-display text-[22px] font-semibold leading-tight text-ink m-0 md:text-[28px]">
                    {open.label}: что подойдёт
                  </h3>
                  <Link to="/products" className="text-[14px] font-medium text-primary no-underline hover:underline md:text-[16px]">
                    Весь каталог
                  </Link>
                </div>

                {/* На узких экранах — горизонтальная лента с прилипанием, на широких — сетка. */}
                <div className="-mx-6 mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4">
                  {openProducts.map((product) => (
                    <div
                      key={product.id}
                      className="w-[76vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink"
                    >
                      <ProductCardV2 product={product} />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
