import { Link } from 'react-router-dom';
import { Button } from '../../ui/Button';
import { useText } from '../../../store/useTextsStore';

/* ─────────────── Lab grid · фон-микроскоп с CSS rotation ─────────────── */
function LabGrid() {
  const majorTicks = Array.from({ length: 12 }, (_, i) => i * 30);
  const minorTicks = Array.from({ length: 72 }, (_, i) => i * 5).filter((d) => d % 30 !== 0);

  return (
    <svg
      viewBox="-200 -200 400 400"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <circle r="180" opacity="0.16" />
        <circle r="120" opacity="0.10" />
        <circle r="60" opacity="0.10" />
      </g>

      <g stroke="currentColor" strokeWidth="0.7" opacity="0.32">
        {majorTicks.map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={`maj-${deg}`}
              x1={175 * Math.cos(a)} y1={175 * Math.sin(a)}
              x2={188 * Math.cos(a)} y2={188 * Math.sin(a)}
            />
          );
        })}
      </g>

      <g stroke="currentColor" strokeWidth="0.4" opacity="0.18">
        {minorTicks.map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <line
              key={`min-${deg}`}
              x1={178 * Math.cos(a)} y1={178 * Math.sin(a)}
              x2={186 * Math.cos(a)} y2={186 * Math.sin(a)}
            />
          );
        })}
      </g>

      <g fill="currentColor" opacity="0.45" fontSize="7.5" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.05em' }}>
        <text x="0" y="-194" textAnchor="middle">0°</text>
        <text x="194" y="2" textAnchor="start">90°</text>
        <text x="0" y="200" textAnchor="middle">180°</text>
        <text x="-194" y="2" textAnchor="end">270°</text>
      </g>

      <circle
        r="155"
        fill="none" stroke="currentColor" strokeWidth="0.5"
        strokeDasharray="2 6" opacity="0.28"
        className="hero-orbit-counter"
      />

      <g className="hero-scan-sweep">
        <line x1="-178" x2="178" y1="0" y2="0" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
        <line x1="-178" x2="178" y1="2.5" y2="2.5" stroke="currentColor" strokeWidth="0.4" opacity="0.22" />
        <line x1="-178" x2="178" y1="5" y2="5" stroke="currentColor" strokeWidth="0.4" opacity="0.10" />
      </g>

      <g stroke="currentColor" strokeWidth="0.9" opacity="0.45" fill="none">
        <path d="M -190 -180 L -190 -190 L -180 -190" />
        <path d="M 180 -190 L 190 -190 L 190 -180" />
        <path d="M 190 180 L 190 190 L 180 190" />
        <path d="M -180 190 L -190 190 L -190 180" />
      </g>

      {/* Top-left · brand meta */}
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>
        <text x="-178" y="-168" opacity="0.65">EST · 2014</text>
        <text x="-178" y="-159" opacity="0.45">PHARMACOPOEIA · RU</text>
      </g>

      {/* Top-right · partner */}
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif" textAnchor="end"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}>
        <text x="178" y="-168" opacity="0.65">СО РАН</text>
        <text x="178" y="-159" opacity="0.45">SCIENTIFIC PARTNER</text>
      </g>

      {/* Scale bar */}
      <g stroke="currentColor" strokeWidth="0.7" opacity="0.55">
        <line x1="98" y1="172" x2="178" y2="172" />
        <line x1="98" y1="167" x2="98" y2="177" />
        <line x1="138" y1="169" x2="138" y2="175" />
        <line x1="178" y1="167" x2="178" y2="177" />
      </g>
      <text x="178" y="186" textAnchor="end" fill="currentColor" opacity="0.65"
            fontSize="7.5" fontFamily="Inter, sans-serif"
            style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}>GMP · CERTIFIED</text>

      {/* Bottom-left · scan active */}
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>
        <text x="-178" y="184" opacity="0.65">SCAN ACTIVE</text>
      </g>
      <circle cx="-122" cy="181" r="2" fill="currentColor" className="hero-scan-pulse" />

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

/* ─────────────── Phase 1 · логотип в лабораторной сетке ─────────────── */
export function Phase1Crab() {
  const t = useText();

  return (
    <div className="h-screen flex items-center bg-bg overflow-hidden pt-20 pb-12">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <span className="pill-outline mb-8">
              <span className="w-1 h-1 rounded-full bg-mint-deep" />
              {t('hero.badge', 'Основа формул · Хитозан')}
            </span>

            <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-ink leading-[0.95] tracking-tight mt-8">
              {t('hero.title', 'Хитозан')}
            </h1>
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-mint-deep leading-[0.95] tracking-tight mb-8">
              {t('hero.titleAccent', 'Дар океана')}
            </h1>

            <p className="text-muted text-[16px] leading-relaxed mb-10 max-w-md">
              {t('hero.description', 'Биосовместимый полимер из панцирей ракообразных. Трансдермальная доставка активных веществ на клеточном уровне.')}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link to="/products">
                <Button variant="primary" size="lg" arrow>Каталог</Button>
              </Link>
              <Link to="/technology">
                <Button variant="outline" size="lg">Технология</Button>
              </Link>
            </div>

            <p className="hidden lg:block text-[11px] text-subtle mt-12 tracking-[0.18em] uppercase">
              ↓ Прокрутите чтобы увидеть путь молекулы
            </p>
          </div>

          {/* Right · lab grid + logo as specimen */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-square max-w-[560px] mx-auto w-full">
              <div className="absolute inset-0 text-ink">
                <LabGrid />
              </div>
              <div className="absolute inset-0 flex items-center justify-center p-16">
                <img
                  src="/logo.png"
                  alt="EcoElement"
                  className="w-full h-full object-contain max-w-[320px] max-h-[320px]"
                  loading="eager"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
