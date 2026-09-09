import { motion } from 'framer-motion';

/* ──────────────── Phase 2 · Хитозановая полимерная цепь (large) ──────────────── */
function PolymerChain() {
  // 6 hex колец связанных в горизонтальную полимерную цепь
  const hexes = [
    { cx: 60,  cy: 130 },
    { cx: 140, cy: 110 },
    { cx: 220, cy: 130 },
    { cx: 300, cy: 110 },
    { cx: 380, cy: 130 },
    { cx: 460, cy: 110 },
  ];
  const size = 38;

  function vertices(cx: number, cy: number) {
    return Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      return { x: cx + size * Math.cos(angle), y: cy + size * Math.sin(angle) };
    });
  }

  return (
    <svg viewBox="0 0 540 320" className="w-full h-full" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="0.9" opacity="0.4" fill="none">
        <path d="M 10 30 L 10 20 L 20 20" />
        <path d="M 520 20 L 530 20 L 530 30" />
        <path d="M 530 290 L 530 300 L 520 300" />
        <path d="M 20 300 L 10 300 L 10 290" />
      </g>

      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>
        <text x="20" y="36" opacity="0.65">CHITOSAN POLYMER · n &gt; 1000</text>
        <text x="20" y="46" opacity="0.45">β(1→4) glycosidic bonds</text>
      </g>
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif" textAnchor="end"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}>
        <text x="520" y="36" opacity="0.65">MW 50–500 kDa</text>
        <text x="520" y="46" opacity="0.45">DD 75–95%</text>
      </g>

      <g stroke="currentColor" strokeWidth="1" className="hero-bond-pulse">
        <line x1="84"  y1="108" x2="116" y2="132" />
        <line x1="164" y1="88"  x2="196" y2="108" />
        <line x1="244" y1="108" x2="276" y2="132" />
        <line x1="324" y1="88"  x2="356" y2="108" />
        <line x1="404" y1="108" x2="436" y2="132" />
      </g>
      <g fill="currentColor" fontSize="6" opacity="0.45" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}>
        <text x="100" y="108">β1,4</text>
        <text x="180" y="88">β1,4</text>
        <text x="260" y="108">β1,4</text>
        <text x="340" y="88">β1,4</text>
        <text x="420" y="108">β1,4</text>
      </g>

      {hexes.map((h, i) => {
        const v = vertices(h.cx, h.cy);
        return (
          <polygon
            key={i}
            points={v.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinejoin="round"
            opacity="0.65"
          />
        );
      })}

      {hexes.map((h, hexIdx) =>
        vertices(h.cx, h.cy).map((v, vertIdx) => (
          <motion.circle
            key={`a-${hexIdx}-${vertIdx}`}
            cx={v.x}
            cy={v.y}
            r="2.4"
            fill="currentColor"
            initial={{ r: 2.4, opacity: 0.55 }}
            animate={{ r: [2.4, 4, 2.4], opacity: [0.55, 1, 0.55] }}
            transition={{
              duration: 2.4,
              ease: 'easeInOut',
              repeat: Infinity,
              delay: hexIdx * 0.3 + vertIdx * 0.06,
            }}
          />
        ))
      )}

      <g stroke="currentColor" strokeWidth="0.4" opacity="0.5" fill="none">
        <line x1="140" y1="72"  x2="140" y2="56" />
        <line x1="173" y1="129" x2="200" y2="138" />
        <line x1="107" y1="129" x2="80"  y2="138" />
      </g>
      <g fill="currentColor" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}>
        <text x="140" y="50" textAnchor="middle" fontSize="7" opacity="0.85">NH₂</text>
        <text x="140" y="42" textAnchor="middle" fontSize="6" opacity="0.5">amino group</text>
        <text x="202" y="142" fontSize="7" opacity="0.85">OH</text>
        <text x="202" y="150" fontSize="6" opacity="0.5">hydroxyl</text>
        <text x="78" y="142" textAnchor="end" fontSize="7" opacity="0.85">CH₂OH</text>
        <text x="78" y="150" textAnchor="end" fontSize="6" opacity="0.5">primary alcohol</text>
      </g>

      <g fill="currentColor" opacity="0.4">
        <circle cx="500" cy="120" r="1.5" />
        <circle cx="510" cy="120" r="1.5" />
        <circle cx="520" cy="120" r="1.5" />
      </g>
      <text x="528" y="124" fill="currentColor" opacity="0.45" fontSize="7"
            fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.10em' }}>n</text>

      <g stroke="currentColor" strokeWidth="0.5" opacity="0.2">
        <line x1="20" y1="240" x2="520" y2="240" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1={20 + i * 83.3} y1="234" x2={20 + i * 83.3} y2="246" />
        ))}
      </g>
      <g fill="currentColor" opacity="0.4" fontSize="8" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}>
        <text x="20"  y="262" textAnchor="middle">C-1</text>
        <text x="103" y="262" textAnchor="middle">C-2</text>
        <text x="186" y="262" textAnchor="middle">C-3</text>
        <text x="270" y="262" textAnchor="middle">C-4</text>
        <text x="353" y="262" textAnchor="middle">C-5</text>
        <text x="436" y="262" textAnchor="middle">C-6</text>
        <text x="520" y="262" textAnchor="middle">C-n</text>
      </g>
      <text x="270" y="284" textAnchor="middle" fill="currentColor" opacity="0.5" fontSize="7"
            fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.18em' }}>
        ПОЛИМЕРНАЯ ЦЕПЬ
      </text>
    </svg>
  );
}

export function Phase2Molecule() {
  return (
    <div className="h-screen flex items-center bg-bg overflow-hidden pt-20 pb-12">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <span className="pill-outline mb-8">
              <span className="w-1 h-1 rounded-full bg-mint-deep" />
              02 · Структура
            </span>

            <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-ink leading-[0.95] tracking-tight mt-8">
              Полимерная
            </h2>
            <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-mint-deep leading-[0.95] tracking-tight mb-8">
              цепь
            </h2>

            <p className="text-muted text-[16px] leading-relaxed mb-6 max-w-md">
              N-ацетил-D-глюкозамин соединён β(1→4)-гликозидной связью в длинные цепи. Биосовместим, биодеградируем, гипоаллергенен.
            </p>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 max-w-md">
              <div className="border-l border-line-strong pl-3">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-mint-deep">Молярная масса</dt>
                <dd className="font-display text-lg font-semibold text-ink tabular-nums mt-1">50–500 kDa</dd>
              </div>
              <div className="border-l border-line-strong pl-3">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-mint-deep">Степень деацетилирования</dt>
                <dd className="font-display text-lg font-semibold text-ink tabular-nums mt-1">75–95%</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 relative">
            <div className="aspect-[5/3] rounded-2xl border border-line bg-surface p-6 md:p-10 text-mint-deep">
              <PolymerChain />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
