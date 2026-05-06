import { Link } from 'react-router-dom';
import { Button } from '../../ui/Button';
import { useText } from '../../../store/useTextsStore';

/* ─────────────── Lab grid · фон-микроскоп с CSS rotation ─────────────── */
function LabGrid() {
  const majorTicks = Array.from({ length: 12 }, (_, i) => i * 30);
  const minorTicks = Array.from({ length: 72 }, (_, i) => i * 5).filter((d) => d % 30 !== 0);

  return (
    <svg
      viewBox="-220 -220 440 440"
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

      {/* Cardinal angle labels — теперь с правильным viewBox-запасом, не обрезаются */}
      <g fill="currentColor" opacity="0.45" fontSize="9" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.05em' }}>
        <text x="0" y="-196" textAnchor="middle">0°</text>
        <text x="200" y="3" textAnchor="start">90°</text>
        <text x="0" y="206" textAnchor="middle">180°</text>
        <text x="-200" y="3" textAnchor="end">270°</text>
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
        <path d="M -200 -190 L -200 -200 L -190 -200" />
        <path d="M 190 -200 L 200 -200 L 200 -190" />
        <path d="M 200 190 L 200 200 L 190 200" />
        <path d="M -190 200 L -200 200 L -200 190" />
      </g>

      {/* Top-left · brand meta */}
      <g fill="currentColor" fontSize="8" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}>
        <text x="-188" y="-178" opacity="0.65">EST · 2014</text>
        <text x="-188" y="-167" opacity="0.45">PHARMACOPOEIA · RU</text>
      </g>

      {/* Top-right · partner */}
      <g fill="currentColor" fontSize="8" fontFamily="Inter, sans-serif" textAnchor="end"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>
        <text x="188" y="-178" opacity="0.65">СО РАН</text>
        <text x="188" y="-167" opacity="0.45">SCIENTIFIC PARTNER</text>
      </g>

      {/* Scale bar · bottom-right */}
      <g stroke="currentColor" strokeWidth="0.7" opacity="0.55">
        <line x1="108" y1="180" x2="188" y2="180" />
        <line x1="108" y1="175" x2="108" y2="185" />
        <line x1="148" y1="177" x2="148" y2="183" />
        <line x1="188" y1="175" x2="188" y2="185" />
      </g>
      <text x="188" y="194" textAnchor="end" fill="currentColor" opacity="0.65"
            fontSize="8" fontFamily="Inter, sans-serif"
            style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>GMP · CERTIFIED</text>

      {/* Bottom-left · scan active */}
      <g fill="currentColor" fontSize="8" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}>
        <text x="-188" y="194" opacity="0.65">SCAN ACTIVE</text>
      </g>
      <circle cx="-128" cy="191" r="2" fill="currentColor" className="hero-scan-pulse" />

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

/* ───────────── Phase 1 · пустая лабораторная сетка пока выбираем краба ───────────── */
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

          {/* Right · empty lab grid (краб появится сюда после выбора) */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-square max-w-[560px] mx-auto w-full">
              <div className="absolute inset-0 text-ink">
                <LabGrid />
              </div>

              {/* Subtle placeholder watermark пока нет краба · хитозановая молекула C₈H₁₃NO₅ */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-mint-deep/30 pointer-events-none select-none">
                <span className="font-display text-[clamp(2.5rem,5vw,4rem)] font-semibold tabular-nums tracking-tight">
                  C₈H₁₃NO₅
                </span>
                <span className="text-[10px] tracking-[0.24em] uppercase mt-2 text-mint-deep/50">
                  Chitosan monomer
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
