import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

interface Slide {
  image: string;
  label: string;
  title: string;
  subtitle: string;
}

const slides: Slide[] = [
  {
    image: '/hero/slide1.jpg',
    label: 'Энтеросорбент-регенерант',
    title: 'Умный детокс и регенерация',
    subtitle: 'хитозан — эликсир долголетия',
  },
  {
    image: '/hero/slide2.jpg',
    label: 'Гигиенический спрей для носа и полости рта',
    title: 'Коллоидное серебро и хитозан',
    subtitle: 'двойная формула защиты!',
  },
  {
    image: '/hero/slide3.jpg',
    label: 'Хрустящая пастила без сахара',
    title: 'Удовольствие с пользой',
    subtitle: 'пастила без сахара и яичного белка, с хитозаном и кордицепсом',
  },
  {
    image: '/hero/slide4.jpg',
    label: 'Гель-бальзам питающий',
    title: 'Мощный коктейль для суставов и мышц',
    subtitle: 'хитозан, глюкозамин, хондроитин, коллоидное золото и серебро',
  },
  {
    image: '/hero/slide5.jpg',
    label: 'Чага + хитозан',
    title: 'Чага + хитозан',
    subtitle: 'суперфуд сибирских долгожителей',
  },
];

const stats = [
  { value: '99.9%', label: 'Эффективность' },
  { value: '0.01μ', label: 'Размер частиц' },
  { value: '20', label: 'Патентов' },
];

const DESCRIPTION =
  'EcoElement — это результат многолетней работы команды врачей и учёных Новосибирска по созданию интеллектуальных форм хитозана.';

export function HeroSection() {
  const [active, setActive] = useState(0);

  const go = useCallback((next: number) => setActive((next + slides.length) % slides.length), []);

  useEffect(() => {
    const t = setInterval(() => setActive((a) => (a + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, []);

  const slide = slides[active];

  return (
    <section className="relative overflow-hidden bg-surface-soft pt-28 pb-16 md:pt-36 lg:pt-40 lg:pb-24">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 items-center">
          {/* Text column */}
          <div className="order-2 lg:order-1">
            <div className="flex items-center gap-3 mb-6">
              <span className="h-px w-9 bg-accent" />
              <span className="text-[12px] font-medium uppercase tracking-[0.18em] text-accent">Новосибирск</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <h1 className="font-display font-extrabold text-ink leading-[1.02] tracking-tight"
                    style={{ fontSize: 'clamp(2.4rem, 5vw, 4.5rem)' }}>
                  {slide.title}
                </h1>
                <p className="font-display text-accent font-semibold mt-3 leading-tight"
                   style={{ fontSize: 'clamp(1.3rem, 2.6vw, 2.4rem)' }}>
                  {slide.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            <p className="text-muted text-[15px] md:text-[16px] leading-relaxed max-w-lg mt-6">{DESCRIPTION}</p>

            <div className="mt-8">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 no-underline rounded-full bg-accent text-white px-7 py-3.5 text-[15px] font-medium hover:bg-accent-deep transition-colors"
              >
                Перейти в каталог
                <span aria-hidden="true">↗</span>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 max-w-md mt-10 pt-8 border-t border-line">
              {stats.map((s) => (
                <div key={s.label}>
                  <div className="font-display text-ink font-bold tabular-nums leading-none"
                       style={{ fontSize: 'clamp(1.6rem, 3vw, 2.6rem)' }}>
                    {s.value}
                  </div>
                  <div className="text-subtle text-[12px] md:text-[13px] mt-2">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Image column */}
          <div className="order-1 lg:order-2">
            <div className="relative aspect-square rounded-[28px] lg:rounded-[44px] overflow-hidden bg-surface-tint shadow-[0_50px_120px_-40px_rgba(46,60,86,0.35)]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={active}
                  src={slide.image}
                  alt={slide.label}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 w-full h-full object-cover"
                  loading="eager"
                />
              </AnimatePresence>

              {/* Product label chip */}
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start gap-3">
                <span className="bg-surface/90 backdrop-blur-sm text-ink text-[12px] md:text-[13px] font-medium px-4 py-2 rounded-full max-w-[70%] leading-snug">
                  {slide.label}
                </span>
                <span className="bg-accent text-white text-[10px] font-semibold tracking-[0.14em] uppercase px-3 py-2 rounded-full shrink-0">
                  Doctor Eco
                </span>
              </div>

              {/* Controls */}
              <button
                type="button"
                onClick={() => go(active - 1)}
                aria-label="Предыдущий слайд"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/85 backdrop-blur text-ink flex items-center justify-center hover:bg-surface transition-colors"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(active + 1)}
                aria-label="Следующий слайд"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/85 backdrop-blur text-ink flex items-center justify-center hover:bg-surface transition-colors"
              >
                ›
              </button>

              {/* Dots */}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Слайд ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${i === active ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
