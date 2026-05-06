import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useText } from '../../store/useTextsStore';

function HairlineRings() {
  return (
    <svg
      viewBox="-200 -200 400 400"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <circle r="180" opacity="0.05" />
        <circle r="150" opacity="0.07" />
        <circle r="120" opacity="0.10" />
        <circle r="90" opacity="0.13" />
        <circle r="60" opacity="0.16" />
        <circle r="30" opacity="0.20" />
      </g>
      <g stroke="currentColor" strokeWidth="0.5" opacity="0.14">
        <line x1="0" y1="-188" x2="0" y2="-172" />
        <line x1="133" y1="-133" x2="121" y2="-121" />
        <line x1="188" y1="0" x2="172" y2="0" />
        <line x1="133" y1="133" x2="121" y2="121" />
        <line x1="0" y1="188" x2="0" y2="172" />
        <line x1="-133" y1="133" x2="-121" y2="121" />
        <line x1="-188" y1="0" x2="-172" y2="0" />
        <line x1="-133" y1="-133" x2="-121" y2="-121" />
      </g>
    </svg>
  );
}

function HeroCrab() {
  return (
    <svg
      viewBox="-130 -90 260 200"
      className="relative w-full h-full"
      aria-hidden="true"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Carapace */}
        <path d="M -56 4 C -60 -24, -30 -46, 0 -46 C 30 -46, 60 -24, 56 4 C 54 18, 32 32, 0 32 C -32 32, -54 18, -56 4 Z" />
        <path d="M -42 -10 C -38 -24, -18 -32, 0 -32 C 18 -32, 38 -24, 42 -10" opacity="0.5" />
        <path d="M -28 -6 C -22 -14, -10 -18, 0 -18 C 10 -18, 22 -14, 28 -6" opacity="0.3" />

        {/* Eyes */}
        <circle cx="-13" cy="-19" r="2" fill="currentColor" stroke="none" />
        <circle cx="13" cy="-19" r="2" fill="currentColor" stroke="none" />

        {/* Left claw */}
        <path d="M -54 -4 C -76 -10, -94 -28, -106 -44" />
        <path d="M -106 -44 C -114 -54, -118 -64, -114 -72" />
        <path d="M -106 -44 C -100 -56, -94 -64, -86 -66" />
        <path d="M -114 -72 L -86 -66" opacity="0.5" />

        {/* Right claw */}
        <path d="M 54 -4 C 76 -10, 94 -28, 106 -44" />
        <path d="M 106 -44 C 114 -54, 118 -64, 114 -72" />
        <path d="M 106 -44 C 100 -56, 94 -64, 86 -66" />
        <path d="M 114 -72 L 86 -66" opacity="0.5" />

        {/* Left legs */}
        <path d="M -50 8 C -70 14, -86 22, -98 32" />
        <path d="M -52 14 C -74 26, -90 40, -98 54" />
        <path d="M -46 22 C -64 38, -76 54, -82 70" />
        <path d="M -36 28 C -46 46, -52 62, -52 78" />

        {/* Right legs */}
        <path d="M 50 8 C 70 14, 86 22, 98 32" />
        <path d="M 52 14 C 74 26, 90 40, 98 54" />
        <path d="M 46 22 C 64 38, 76 54, 82 70" />
        <path d="M 36 28 C 46 46, 52 62, 52 78" />
      </g>
    </svg>
  );
}

const stats = [
  { val: '>10', sub: 'лет R&D', tabular: true },
  { val: '4', sub: 'препарата в линейке', tabular: true },
  { val: 'СО РАН', sub: 'научный партнёр', tabular: false },
  { val: 'GMP', sub: 'сертификат', tabular: false },
];

export function HeroSection() {
  const t = useText();

  return (
    <section className="relative min-h-[90vh] flex items-center bg-bg overflow-hidden pt-28 pb-16">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left · content */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <span className="pill-outline">
                <span className="w-1 h-1 rounded-full bg-mint-deep" />
                {t('hero.badge', 'Основа формул · Хитозан')}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-ink leading-[0.95] tracking-tight"
            >
              {t('hero.title', 'Хитозан')}
            </motion.h1>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-mint-deep leading-[0.95] tracking-tight mb-8"
            >
              {t('hero.titleAccent', 'Дар океана')}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.28 }}
              className="text-muted text-[16px] leading-relaxed mb-10 max-w-md"
            >
              {t('hero.description', 'Биосовместимый полимер из панцирей ракообразных. Трансдермальная доставка активных веществ на клеточном уровне. Разработано совместно с Сибирским отделением РАН.')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="flex flex-wrap gap-3"
            >
              <Link to="/products">
                <Button variant="primary" size="lg" arrow>Каталог</Button>
              </Link>
              <Link to="/technology">
                <Button variant="outline" size="lg">Технология</Button>
              </Link>
            </motion.div>
          </div>

          {/* Right · crab + hairline rings (placeholder для финального ассета) */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-square max-w-[520px] mx-auto w-full">
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.2, delay: 0.2 }}
                className="absolute inset-0 text-ink"
              >
                <HairlineRings />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.5 }}
                className="absolute inset-0 flex items-center justify-center text-ink p-12"
              >
                <div className="w-full h-full max-w-[420px] max-h-[420px]">
                  <HeroCrab />
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Stat strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-16 lg:mt-24 pt-8 border-t border-line grid grid-cols-2 md:grid-cols-4 gap-6"
        >
          {stats.map((s) => (
            <div key={s.sub}>
              <p className={`font-display text-3xl md:text-4xl font-semibold text-ink ${s.tabular ? 'tabular-nums' : ''}`}>
                {s.val}
              </p>
              <p className="text-[13px] text-muted mt-2">{s.sub}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
