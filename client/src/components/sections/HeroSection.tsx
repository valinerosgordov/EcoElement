import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useText } from '../../store/useTextsStore';

function HairlineRings() {
  const drifters = [
    { initX: -140, initY: -80, size: 2 },
    { initX: 110, initY: -130, size: 1.6 },
    { initX: -90, initY: 110, size: 1.4 },
    { initX: 150, initY: 90, size: 2 },
    { initX: -160, initY: 30, size: 1.2 },
    { initX: 80, initY: 150, size: 1.6 },
  ];

  return (
    <svg
      viewBox="-200 -200 400 400"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      {/* Static concentric rings */}
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <circle r="180" opacity="0.05" />
        <circle r="150" opacity="0.07" />
        <circle r="120" opacity="0.10" />
        <circle r="90" opacity="0.13" />
        <circle r="60" opacity="0.16" />
        <circle r="30" opacity="0.20" />
      </g>

      {/* Slow rotating tick scope */}
      <motion.g
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.18"
        animate={{ rotate: 360 }}
        transition={{ duration: 120, ease: 'linear', repeat: Infinity }}
        style={{ transformOrigin: '0 0' }}
      >
        <line x1="0" y1="-188" x2="0" y2="-172" />
        <line x1="133" y1="-133" x2="121" y2="-121" />
        <line x1="188" y1="0" x2="172" y2="0" />
        <line x1="133" y1="133" x2="121" y2="121" />
        <line x1="0" y1="188" x2="0" y2="172" />
        <line x1="-133" y1="133" x2="-121" y2="121" />
        <line x1="-188" y1="0" x2="-172" y2="0" />
        <line x1="-133" y1="-133" x2="-121" y2="-121" />
      </motion.g>

      {/* Counter-rotating dashed orbit */}
      <motion.circle
        r="155"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 6"
        opacity="0.18"
        animate={{ rotate: -360 }}
        transition={{ duration: 90, ease: 'linear', repeat: Infinity }}
        style={{ transformOrigin: '0 0' }}
      />

      {/* Drifting atom particles */}
      {drifters.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.initX}
          cy={p.initY}
          r={p.size}
          fill="currentColor"
          opacity="0.4"
          animate={{
            x: [0, 14, -8, 0],
            y: [0, -10, 6, 0],
            opacity: [0.35, 0.7, 0.3, 0.35],
          }}
          transition={{
            duration: 9 + i * 1.5,
            ease: 'easeInOut',
            repeat: Infinity,
            delay: i * 0.7,
          }}
        />
      ))}
    </svg>
  );
}

function HeroCrab() {
  return (
    <motion.svg
      viewBox="-160 -130 320 260"
      className="relative w-full h-full"
      aria-hidden="true"
      animate={{ scale: [1, 1.015, 1] }}
      transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Carapace · wide oval (typical crab proportions) */}
        <ellipse cx="0" cy="8" rx="68" ry="40" />
        <path d="M -52 -2 C -42 -22, -22 -30, 0 -30 C 22 -30, 42 -22, 52 -2" opacity="0.5" />
        <path d="M -36 6 C -28 -8, -14 -14, 0 -14 C 14 -14, 28 -8, 36 6" opacity="0.28" />
        <path d="M -8 28 Q 0 32, 8 28" opacity="0.4" />

        {/* Eye stalks */}
        <line x1="-16" y1="-14" x2="-18" y2="-22" opacity="0.6" />
        <line x1="16" y1="-14" x2="18" y2="-22" opacity="0.6" />

        {/* Eyes · blink */}
        <motion.circle
          cx="-18" cy="-22" r="3" fill="currentColor" stroke="none"
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 5, times: [0, 0.42, 0.46, 0.5, 1], ease: 'easeInOut', repeat: Infinity }}
          style={{ transformOrigin: '-18px -22px' }}
        />
        <motion.circle
          cx="18" cy="-22" r="3" fill="currentColor" stroke="none"
          animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
          transition={{ duration: 5, times: [0, 0.42, 0.46, 0.5, 1], ease: 'easeInOut', repeat: Infinity }}
          style={{ transformOrigin: '18px -22px' }}
        />

        {/* LEFT cheliped (claw) · upper arm + forearm static, pincer animated */}
        <path d="M -50 -8 C -68 -22, -82 -36, -90 -52" />
        <path d="M -90 -52 C -98 -64, -106 -72, -116 -78" />
        <motion.g
          animate={{ rotate: [0, -6, 0] }}
          transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
          style={{ transformOrigin: '-116px -78px' }}
        >
          {/* Fixed finger (dactyl) */}
          <path d="M -116 -78 C -126 -86, -134 -88, -140 -82 C -136 -76, -128 -74, -120 -78" />
          {/* Movable finger */}
          <path d="M -116 -78 C -120 -68, -120 -60, -114 -56 C -108 -60, -106 -68, -110 -74" />
        </motion.g>
        <circle cx="-90" cy="-52" r="1.5" fill="currentColor" stroke="none" opacity="0.5" />

        {/* RIGHT cheliped · mirrored, offset phase */}
        <path d="M 50 -8 C 68 -22, 82 -36, 90 -52" />
        <path d="M 90 -52 C 98 -64, 106 -72, 116 -78" />
        <motion.g
          animate={{ rotate: [0, 6, 0] }}
          transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity, delay: 2 }}
          style={{ transformOrigin: '116px -78px' }}
        >
          <path d="M 116 -78 C 126 -86, 134 -88, 140 -82 C 136 -76, 128 -74, 120 -78" />
          <path d="M 116 -78 C 120 -68, 120 -60, 114 -56 C 108 -60, 106 -68, 110 -74" />
        </motion.g>
        <circle cx="90" cy="-52" r="1.5" fill="currentColor" stroke="none" opacity="0.5" />

        {/* Walking legs · 4 pairs each side */}
        <path d="M -56 4 C -78 0, -96 4, -108 16" />
        <path d="M -108 16 L -118 22" />
        <path d="M -60 18 C -84 22, -102 32, -116 44" />
        <path d="M -116 44 L -126 50" />
        <path d="M -56 30 C -78 40, -94 56, -106 72" />
        <path d="M -106 72 L -114 80" />
        <path d="M -46 40 C -62 56, -74 74, -82 92" />
        <path d="M -82 92 L -86 102" />

        <path d="M 56 4 C 78 0, 96 4, 108 16" />
        <path d="M 108 16 L 118 22" />
        <path d="M 60 18 C 84 22, 102 32, 116 44" />
        <path d="M 116 44 L 126 50" />
        <path d="M 56 30 C 78 40, 94 56, 106 72" />
        <path d="M 106 72 L 114 80" />
        <path d="M 46 40 C 62 56, 74 74, 82 92" />
        <path d="M 82 92 L 86 102" />
      </g>
    </motion.svg>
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

          {/* Right · animated crab + rings */}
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
                className="absolute inset-0 flex items-center justify-center text-ink p-8"
              >
                <div className="w-full h-full max-w-[440px] max-h-[440px]">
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
