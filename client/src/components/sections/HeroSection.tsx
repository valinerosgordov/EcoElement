import { useState, useEffect, useCallback } from 'react';
import { SealBadge } from '../ui/SealBadge';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

interface Slide {
  image: string;
  label: string;
  title: string;
  subtitle: string;
  href: string;
}

/** Пять слайдов первого экрана — состав и порядок из макета. */
const slides: Slide[] = [
  {
    image: '/images/hero-1-crab.jpg',
    label: 'Энтеросорбент-регенерант',
    title: 'Умный детокс и регенерация',
    subtitle: 'хитозан — эликсир долголетия',
    href: '/products/sorbent-600',
  },
  {
    image: '/images/hero-2-drops.jpg',
    label: 'Гигиенический спрей для носа и полости рта',
    title: 'Коллоидное серебро и хитозан',
    subtitle: 'двойная формула защиты',
    href: '/products/angirin',
  },
  {
    image: '/images/hero-3-pastila.jpg',
    label: 'Хрустящая пастила без сахара',
    title: 'Удовольствие с пользой',
    subtitle: 'пастила с хитозаном и кордицепсом',
    href: '/products/pastila-klassika',
  },
  {
    image: '/images/hero-4-gel.jpg',
    label: 'Гель-бальзам для мышц и суставов',
    title: 'Коктейль для суставов и мышц',
    subtitle: 'хитозан, глюкозамин, хондроитин',
    href: '/products/gel-balzam',
  },
  {
    image: '/images/hero-5-chaga.jpg',
    label: 'Чага + хитозан',
    title: 'Суперфуд сибирских долгожителей',
    subtitle: 'сублимированный экстракт чаги',
    href: '/products/chaga',
  },
];

const stats = [
  { value: '99.9%', label: 'Эффективность' },
  { value: '0.01μ', label: 'Размер частиц' },
  { value: '20',    label: 'Патентов' },
];

const DESCRIPTION =
  'EcoElement — это результат многолетней работы команды врачей и учёных Новосибирска по созданию интеллектуальных форм хитозана.';

/** Первый экран: градиентный блок 1896×841 (r24) с текстом слева и карточкой-слайдером справа. */
export function HeroSection() {
  const [active, setActive] = useState(0);

  const go = useCallback((next: number) => setActive((next + slides.length) % slides.length), []);

  useEffect(() => {
    const t = setInterval(() => setActive((a) => (a + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, []);

  const slide = slides[active];

  return (
    <section className="shell mt-3 lg:mt-6">
      <div className="block-card grad-hero">
        {/* Водяной знак «БИО» из макета */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute select-none font-display font-semibold text-white/10"
          style={{ fontSize: 'clamp(180px, 26vw, 500px)', lineHeight: .8, left: '38%', top: '-8%' }}
        >
          БИО
        </span>

        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 p-5 sm:p-8 lg:p-12">
          {/* Левая колонка */}
          <div className="flex flex-col text-white">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <h1 className="t-hero text-white m-0">{slide.title}</h1>
                <p className="t-hero-sub text-white m-0 mt-4 lg:mt-6">{slide.subtitle}</p>
              </motion.div>
            </AnimatePresence>

            <p className="t-body-lg text-white mt-6 lg:mt-10 max-w-[700px]">{DESCRIPTION}</p>

            <div className="mt-7 lg:mt-10">
              <Link to="/products" className="btn-m btn-m-primary px-6 py-3 lg:px-6 lg:py-3">
                Перейти в каталог
              </Link>
            </div>

            {/* Показатели */}
            <div className="mt-10 lg:mt-auto lg:pt-16 flex flex-wrap gap-6 lg:gap-12">
              {stats.map((s) => (
                <div key={s.label} className="pl-6 border-l border-white/40">
                  <div className="t-num text-white tabular-nums">{s.value}</div>
                  <div className="t-body-lg text-white mt-3">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Карточка-слайдер */}
          <div className="relative rounded-[12px] overflow-hidden aspect-[888/745] bg-white/20">
            <AnimatePresence mode="wait">
              <motion.img
                key={active}
                src={slide.image}
                alt={slide.label}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 w-full h-full object-cover"
                loading="eager"
              />
            </AnimatePresence>

            <SealBadge className="right-3 top-3 h-14 w-14 lg:right-6 lg:top-6 lg:h-[110px] lg:w-[110px]" />

            {/* Плашка с названием продукта */}
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute left-3 top-3 lg:left-6 lg:top-6 max-w-[70%]"
              >
                <span className="block rounded-[12px] bg-surface-tint/80 backdrop-blur-sm px-4 py-3 lg:px-5 lg:py-5 font-display font-semibold text-ink text-[15px] lg:text-[30px] leading-none">
                  {slide.label}
                </span>
              </motion.div>
            </AnimatePresence>

            {/* Кнопка «Подробнее» */}
            <Link
              to={slide.href}
              className="btn-m btn-m-red btn-m-sm absolute left-3 bottom-3 lg:left-6 lg:bottom-6"
            >
              Подробнее
            </Link>

            {/* Точки слайдера */}
            <div className="absolute right-4 bottom-5 lg:right-6 lg:bottom-6 flex items-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Слайд ${i + 1}`}
                  className={`rounded-full bg-white transition-all ${i === active ? 'w-3 h-3' : 'w-2 h-2 opacity-70 hover:opacity-100'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
