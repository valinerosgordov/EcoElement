import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useText } from '../../store/useTextsStore';

/* ───────────────────────── Lab grid · фон-микроскоп ───────────────────────── */
function LabGrid() {
  // Radial tick marks · major every 30°, minor every 5°
  const majorTicks = Array.from({ length: 12 }, (_, i) => i * 30);
  const minorTicks = Array.from({ length: 72 }, (_, i) => i * 5).filter((d) => d % 30 !== 0);

  return (
    <svg
      viewBox="-200 -200 400 400"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      {/* Reference circles */}
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <circle r="180" opacity="0.16" />
        <circle r="120" opacity="0.10" />
        <circle r="60" opacity="0.10" />
      </g>

      {/* Major angle ticks */}
      <g stroke="currentColor" strokeWidth="0.7" opacity="0.32">
        {majorTicks.map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={`maj-${deg}`}
              x1={175 * Math.cos(a)}
              y1={175 * Math.sin(a)}
              x2={188 * Math.cos(a)}
              y2={188 * Math.sin(a)}
            />
          );
        })}
      </g>

      {/* Minor angle ticks */}
      <g stroke="currentColor" strokeWidth="0.4" opacity="0.18">
        {minorTicks.map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={`min-${deg}`}
              x1={178 * Math.cos(a)}
              y1={178 * Math.sin(a)}
              x2={186 * Math.cos(a)}
              y2={186 * Math.sin(a)}
            />
          );
        })}
      </g>

      {/* Cardinal angle labels */}
      <g
        fill="currentColor"
        opacity="0.45"
        fontSize="7.5"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.05em' }}
      >
        <text x="0" y="-194" textAnchor="middle">0°</text>
        <text x="194" y="2" textAnchor="start">90°</text>
        <text x="0" y="200" textAnchor="middle">180°</text>
        <text x="-194" y="2" textAnchor="end">270°</text>
      </g>

      {/* Counter-rotating dashed orbit · slow */}
      <motion.circle
        r="155"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 6"
        opacity="0.28"
        animate={{ rotate: -360 }}
        transition={{ duration: 90, ease: 'linear', repeat: Infinity }}
        style={{ transformOrigin: '0 0' }}
      />

      {/* Scanning line · vertical sweep top → bottom */}
      <motion.g
        animate={{ y: [-180, 180, -180] }}
        transition={{ duration: 9, ease: 'linear', repeat: Infinity }}
      >
        <line x1="-178" x2="178" y1="0" y2="0" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
        <line x1="-178" x2="178" y1="2.5" y2="2.5" stroke="currentColor" strokeWidth="0.4" opacity="0.22" />
        <line x1="-178" x2="178" y1="5" y2="5" stroke="currentColor" strokeWidth="0.4" opacity="0.10" />
      </motion.g>

      {/* Frame corner brackets · lab-style viewport */}
      <g stroke="currentColor" strokeWidth="0.9" opacity="0.45" fill="none">
        <path d="M -190 -180 L -190 -190 L -180 -190" />
        <path d="M 180 -190 L 190 -190 L 190 -180" />
        <path d="M 190 180 L 190 190 L 180 190" />
        <path d="M -180 190 L -190 190 L -190 180" />
      </g>

      {/* Top-left meta */}
      <g
        fill="currentColor"
        fontSize="7.5"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}
      >
        <text x="-178" y="-168" opacity="0.65">ECOELEMENT · R&amp;D</text>
        <text x="-178" y="-159" opacity="0.45">CHITOSAN · BATCH 02-17</text>
      </g>

      {/* Top-right coordinates */}
      <g
        fill="currentColor"
        fontSize="7.5"
        fontFamily="Inter, sans-serif"
        textAnchor="end"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}
      >
        <text x="178" y="-168" opacity="0.65">SAMPLE-04</text>
        <text x="178" y="-159" opacity="0.45">x +0.082</text>
        <text x="178" y="-150" opacity="0.45">y −0.043</text>
      </g>

      {/* Scale bar · bottom-right */}
      <g stroke="currentColor" strokeWidth="0.7" opacity="0.55">
        <line x1="98" y1="172" x2="178" y2="172" />
        <line x1="98" y1="167" x2="98" y2="177" />
        <line x1="138" y1="169" x2="138" y2="175" />
        <line x1="178" y1="167" x2="178" y2="177" />
      </g>
      <text
        x="178" y="186"
        textAnchor="end"
        fill="currentColor"
        opacity="0.65"
        fontSize="7.5"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}
      >
        10 mm
      </text>

      {/* Bottom-left status */}
      <g
        fill="currentColor"
        fontSize="7.5"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}
      >
        <text x="-178" y="184" opacity="0.65">SCAN ACTIVE</text>
      </g>
      <motion.circle
        cx="-122" cy="181" r="2"
        fill="currentColor"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.5, ease: 'easeInOut', repeat: Infinity }}
      />

      {/* Center crosshair */}
      <g stroke="currentColor" strokeWidth="0.6" opacity="0.3">
        <line x1="-12" y1="0" x2="-3" y2="0" />
        <line x1="3" y1="0" x2="12" y2="0" />
        <line x1="0" y1="-12" x2="0" y2="-3" />
        <line x1="0" y1="3" x2="0" y2="12" />
      </g>
      <circle r="1" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

/* ──────────────── Crab specimen · с измерительными лейблами ──────────────── */
function CrabSpecimen() {
  return (
    <motion.svg
      viewBox="-160 -130 320 260"
      className="relative w-full h-full"
      aria-hidden="true"
      animate={{ scale: [1, 1.015, 1] }}
      transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
    >
      {/* Specimen */}
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Carapace · wide oval */}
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

        {/* LEFT cheliped · animated pincer */}
        <path d="M -50 -8 C -68 -22, -82 -36, -90 -52" />
        <path d="M -90 -52 C -98 -64, -106 -72, -116 -78" />
        <motion.g
          animate={{ rotate: [0, -6, 0] }}
          transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
          style={{ transformOrigin: '-116px -78px' }}
        >
          <path d="M -116 -78 C -126 -86, -134 -88, -140 -82 C -136 -76, -128 -74, -120 -78" />
          <path d="M -116 -78 C -120 -68, -120 -60, -114 -56 C -108 -60, -106 -68, -110 -74" />
        </motion.g>
        <circle cx="-90" cy="-52" r="1.5" fill="currentColor" stroke="none" opacity="0.5" />

        {/* RIGHT cheliped */}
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

        {/* Walking legs */}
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

      {/* Measurement leaders + labels · static, hairline */}
      <g stroke="currentColor" strokeWidth="0.4" opacity="0.5" fill="none">
        {/* Carapace · top-right */}
        <line x1="52" y1="-14" x2="106" y2="-46" />
        <circle cx="52" cy="-14" r="1.2" fill="currentColor" stroke="none" />
        {/* Cheliped · top-left */}
        <line x1="-130" y1="-82" x2="-152" y2="-100" />
        <circle cx="-130" cy="-82" r="1.2" fill="currentColor" stroke="none" />
        {/* Walking leg · bottom-right */}
        <line x1="100" y1="56" x2="138" y2="62" />
        <circle cx="100" cy="56" r="1.2" fill="currentColor" stroke="none" />
        {/* Chitin source · bottom-left to body */}
        <line x1="-30" y1="38" x2="-110" y2="84" />
        <circle cx="-30" cy="38" r="1.2" fill="currentColor" stroke="none" />
      </g>

      <g
        fill="currentColor"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}
      >
        {/* Carapace */}
        <text x="108" y="-50" fontSize="7" opacity="0.85">CARAPACE</text>
        <text x="108" y="-42" fontSize="6.5" opacity="0.55">68 × 40 mm</text>

        {/* Cheliped */}
        <text x="-154" y="-104" fontSize="7" opacity="0.85" textAnchor="end">CHELIPED</text>
        <text x="-154" y="-96" fontSize="6.5" opacity="0.55" textAnchor="end">L 12.4 mm</text>

        {/* Walking leg */}
        <text x="140" y="58" fontSize="7" opacity="0.85">PEREIOPOD</text>
        <text x="140" y="66" fontSize="6.5" opacity="0.55">8 segments</text>

        {/* Chitin source */}
        <text x="-112" y="88" fontSize="7" opacity="0.85" textAnchor="end">CHITIN SOURCE</text>
        <text x="-112" y="96" fontSize="6.5" opacity="0.55" textAnchor="end">N-acetyl-D-glucosamine</text>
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

          {/* Right · lab specimen view */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-square max-w-[560px] mx-auto w-full">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.2, delay: 0.2 }}
                className="absolute inset-0 text-ink"
              >
                <LabGrid />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.5 }}
                className="absolute inset-0 flex items-center justify-center text-ink p-12"
              >
                <div className="w-full h-full max-w-[420px] max-h-[420px]">
                  <CrabSpecimen />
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
