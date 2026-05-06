import { motion } from 'framer-motion';

/* ──────────────── Phase 3 · Cell membrane + chitosan delivery ──────────────── */
function CellMembrane() {
  // Двойной слой фосфолипидов · 24 head per row, 2 rows
  const headCount = 18;
  const startX = 30;
  const spacing = 26;

  return (
    <svg viewBox="0 0 540 320" className="w-full h-full" aria-hidden="true">
      {/* Frame */}
      <g stroke="currentColor" strokeWidth="0.9" opacity="0.4" fill="none">
        <path d="M 10 30 L 10 20 L 20 20" />
        <path d="M 520 20 L 530 20 L 530 30" />
        <path d="M 530 290 L 530 300 L 520 300" />
        <path d="M 20 300 L 10 300 L 10 290" />
      </g>

      {/* Meta */}
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.08em' }}>
        <text x="20" y="36" opacity="0.65">CELL MEMBRANE · TRANSDERMAL</text>
        <text x="20" y="46" opacity="0.45">phospholipid bilayer · 7 nm</text>
      </g>
      <g fill="currentColor" fontSize="7.5" fontFamily="Inter, sans-serif" textAnchor="end"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.06em' }}>
        <text x="520" y="36" opacity="0.65">VEHICLE · CHITOSAN</text>
        <text x="520" y="46" opacity="0.45">payload · active compound</text>
      </g>

      {/* Outer space label */}
      <text x="20" y="100" fill="currentColor" opacity="0.5" fontSize="7.5"
            fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.14em' }}>
        EXTRACELLULAR
      </text>
      <line x1="100" y1="96" x2="520" y2="96" stroke="currentColor" strokeWidth="0.4" opacity="0.18" strokeDasharray="2 4" />

      {/* TOP layer — phospholipid heads (circles) + tails (wavy lines) */}
      <g>
        {Array.from({ length: headCount }, (_, i) => {
          const x = startX + i * spacing;
          return (
            <g key={`top-${i}`}>
              <circle cx={x} cy="130" r="6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
              <circle cx={x} cy="130" r="2.5" fill="currentColor" opacity="0.6" />
              <path
                d={`M ${x - 3} 138 Q ${x - 5} 148, ${x - 3} 158 Q ${x - 1} 168, ${x - 3} 178`}
                fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.5"
              />
              <path
                d={`M ${x + 3} 138 Q ${x + 5} 148, ${x + 3} 158 Q ${x + 1} 168, ${x + 3} 178`}
                fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.5"
              />
            </g>
          );
        })}
      </g>

      {/* BOTTOM layer — mirrored */}
      <g>
        {Array.from({ length: headCount }, (_, i) => {
          const x = startX + i * spacing;
          return (
            <g key={`bot-${i}`}>
              <path
                d={`M ${x - 3} 178 Q ${x - 5} 188, ${x - 3} 198 Q ${x - 1} 208, ${x - 3} 218`}
                fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.5"
              />
              <path
                d={`M ${x + 3} 178 Q ${x + 5} 188, ${x + 3} 198 Q ${x + 1} 208, ${x + 3} 218`}
                fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.5"
              />
              <circle cx={x} cy="226" r="6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
              <circle cx={x} cy="226" r="2.5" fill="currentColor" opacity="0.6" />
            </g>
          );
        })}
      </g>

      {/* Inner space label */}
      <line x1="20" y1="260" x2="440" y2="260" stroke="currentColor" strokeWidth="0.4" opacity="0.18" strokeDasharray="2 4" />
      <text x="520" y="265" fill="currentColor" opacity="0.5" fontSize="7.5" textAnchor="end"
            fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.14em' }}>
        INTRACELLULAR
      </text>

      {/* Chitosan vehicle moving through · 3 atoms in line, animated traversal */}
      <motion.g
        animate={{ x: [0, 0, 0], y: [0, 0, 0] }}
        transition={{ duration: 0 }}
      >
        {/* The moving "vehicle" — 4-atom chain that travels diagonally through membrane */}
        <motion.g
          animate={{
            x: [-40, 0, 0, 0, 40],
            y: [-30, 0, 0, 0, 30],
            opacity: [0.4, 1, 1, 1, 0.4],
          }}
          transition={{
            duration: 6,
            ease: 'easeInOut',
            repeat: Infinity,
            times: [0, 0.25, 0.5, 0.75, 1],
          }}
        >
          {/* Position center at (300, 178) — middle of bilayer */}
          <line x1="280" y1="170" x2="320" y2="186" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          <circle cx="280" cy="170" r="3.5" fill="currentColor" opacity="0.85" />
          <circle cx="293" cy="175" r="3" fill="currentColor" opacity="0.85" />
          <circle cx="307" cy="181" r="3" fill="currentColor" opacity="0.85" />
          <circle cx="320" cy="186" r="3.5" fill="currentColor" opacity="0.85" />
        </motion.g>
      </motion.g>

      {/* Active compound dispersing inside (right of membrane) */}
      <motion.g
        animate={{ opacity: [0, 0, 0.7, 0.7, 0] }}
        transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity, times: [0, 0.55, 0.7, 0.9, 1] }}
      >
        <circle cx="370" cy="220" r="2" fill="currentColor" />
        <circle cx="380" cy="232" r="2" fill="currentColor" />
        <circle cx="395" cy="218" r="2" fill="currentColor" />
        <circle cx="405" cy="240" r="2" fill="currentColor" />
        <circle cx="420" cy="222" r="2" fill="currentColor" />
        <circle cx="435" cy="245" r="2" fill="currentColor" />
        <circle cx="450" cy="225" r="2" fill="currentColor" />
      </motion.g>

      {/* Labels with leaders */}
      <g stroke="currentColor" strokeWidth="0.4" opacity="0.5" fill="none">
        <line x1="65" y1="130" x2="65" y2="80" />
        <line x1="200" y1="178" x2="200" y2="80" />
        <line x1="120" y1="226" x2="120" y2="280" />
      </g>
      <g fill="currentColor" fontFamily="Inter, sans-serif"
         style={{ fontFeatureSettings: '"tnum"', letterSpacing: '0.10em' }}>
        <text x="65" y="74" textAnchor="middle" fontSize="7" opacity="0.85">PHOSPHOLIPID</text>
        <text x="65" y="66" textAnchor="middle" fontSize="6" opacity="0.55">hydrophilic head</text>

        <text x="200" y="74" textAnchor="middle" fontSize="7" opacity="0.85">LIPID BILAYER</text>
        <text x="200" y="66" textAnchor="middle" fontSize="6" opacity="0.55">7 nm thickness</text>

        <text x="120" y="290" textAnchor="middle" fontSize="7" opacity="0.85">PHOSPHOLIPID</text>
        <text x="120" y="298" textAnchor="middle" fontSize="6" opacity="0.55">hydrophobic tails</text>
      </g>

      {/* Vehicle label · positioned near membrane crossing point */}
      <g>
        <circle cx="300" cy="178" r="14" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.4" strokeDasharray="2 3" />
        <text x="300" y="155" textAnchor="middle" fill="currentColor" opacity="0.85" fontSize="7"
              fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.10em' }}>
          CHITOSAN VEHICLE
        </text>
        <text x="300" y="147" textAnchor="middle" fill="currentColor" opacity="0.55" fontSize="6"
              fontFamily="Inter, sans-serif" style={{ letterSpacing: '0.10em' }}>
          + active compound
        </text>
      </g>
    </svg>
  );
}

export function Phase3Cell() {
  return (
    <div className="h-screen flex items-center bg-bg overflow-hidden pt-20 pb-12">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <span className="pill-outline mb-8">
              <span className="w-1 h-1 rounded-full bg-mint-deep" />
              03 · Доставка
            </span>

            <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-ink leading-[0.95] tracking-tight mt-8">
              Транс­дермальная
            </h2>
            <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold text-mint-deep leading-[0.95] tracking-tight mb-8">
              доставка
            </h2>

            <p className="text-muted text-[16px] leading-relaxed mb-6 max-w-md">
              Молекула хитозана проникает через липидный бислой клеточной мембраны, доставляя активные вещества непосредственно внутрь клетки.
            </p>

            <dl className="grid grid-cols-1 gap-y-3 max-w-md">
              <div className="border-l border-line-strong pl-3">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-mint-deep">Биодоступность</dt>
                <dd className="font-display text-lg font-semibold text-ink tabular-nums mt-1">×3–7 vs стандартные пути</dd>
              </div>
              <div className="border-l border-line-strong pl-3">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-mint-deep">Точка действия</dt>
                <dd className="font-display text-lg font-semibold text-ink mt-1">Целевая ткань</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 relative">
            <div className="aspect-[5/3] rounded-2xl border border-line bg-surface p-6 md:p-10 text-mint-deep">
              <CellMembrane />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
