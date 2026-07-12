import { motion } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';

function OrbitalDiagram() {
  // 4 атома-продукта вращаются по своим circular orbits вокруг R&D ядра
  const orbits = [
    { phase: 180, r: 190, dotR: 6, ringR: 14, duration: 60 },  // far left
    { phase: 30,  r: 150, dotR: 5, ringR: 12, duration: 80 },  // upper right
    { phase: 340, r: 130, dotR: 5, ringR: 12, duration: 100 }, // right
    { phase: 210, r: 110, dotR: 4, ringR: 10, duration: 120 }, // lower left
  ];

  return (
    <svg viewBox="0 0 460 360" className="w-full h-full" aria-hidden="true">
      {/* Concentric orbital guides · static */}
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <circle cx="230" cy="180" r="190" opacity="0.07" />
        <circle cx="230" cy="180" r="150" opacity="0.10" />
        <circle cx="230" cy="180" r="130" opacity="0.13" />
        <circle cx="230" cy="180" r="110" opacity="0.16" />
      </g>

      {/* Orbiting atoms · each on its own orbit, different speeds */}
      {orbits.map(({ phase, r, dotR, ringR, duration }, i) => {
        const x = 230 + r * Math.cos((phase * Math.PI) / 180);
        const y = 180 + r * Math.sin((phase * Math.PI) / 180);
        return (
          <motion.g
            key={i}
            animate={{ rotate: 360 }}
            transition={{ duration, ease: 'linear', repeat: Infinity }}
            style={{ transformOrigin: '230px 180px' }}
          >
            <circle cx={x} cy={y} r={dotR} fill="currentColor" />
            <circle
              cx={x}
              cy={y}
              r={ringR}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.5"
              opacity="0.4"
            />
          </motion.g>
        );
      })}

      {/* Center · R&D core with pulse glow */}
      <motion.circle
        cx="230"
        cy="180"
        r="20"
        fill="currentColor"
        opacity="0.08"
        initial={{ r: 20, opacity: 0.08 }}
        animate={{ r: [20, 28, 20], opacity: [0.08, 0.14, 0.08] }}
        transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
      />
      <circle cx="230" cy="180" r="44" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
      <circle cx="230" cy="180" r="32" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.4" />
      <text
        x="230"
        y="178"
        textAnchor="middle"
        fill="currentColor"
        fontSize="10"
        fontWeight="500"
        fontFamily="Inter Tight, Inter, sans-serif"
        style={{ letterSpacing: '0.18em' }}
      >
        R&amp;D
      </text>
      <text
        x="230"
        y="192"
        textAnchor="middle"
        fill="currentColor"
        fontSize="9"
        opacity="0.55"
        fontFamily="Inter, sans-serif"
      >
        СО РАН
      </text>

      {/* Timeline ticks · static */}
      <g stroke="currentColor" strokeWidth="0.5" opacity="0.18">
        <line x1="30" y1="320" x2="430" y2="320" />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={30 + i * 100} y1="314" x2={30 + i * 100} y2="326" />
        ))}
      </g>
      <g
        fill="currentColor"
        opacity="0.4"
        fontSize="9"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"' }}
      >
        <text x="30" y="340" textAnchor="middle">2014</text>
        <text x="130" y="340" textAnchor="middle">2017</text>
        <text x="230" y="340" textAnchor="middle">2020</text>
        <text x="330" y="340" textAnchor="middle">2023</text>
        <text x="430" y="340" textAnchor="middle">2026</text>
      </g>
    </svg>
  );
}

const stats = [
  { val: '10+', sub: 'лет R&D', tabular: true },
  { val: '4', sub: 'продукта', tabular: true },
  { val: 'СО РАН', sub: 'партнёр', tabular: false },
];

export function AboutSection() {
  return (
    <section className="py-16 md:py-24 bg-surface-soft">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <AnimatedReveal>
            <div className="aspect-[4/3] rounded-2xl border border-line bg-surface p-8 text-mint-deep">
              <OrbitalDiagram />
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15}>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
                О компании
              </span>
              <span className="h-px w-10 bg-line-strong" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-ink leading-[1.05] tracking-tight mb-5">
              Продукты, которых раньше не&nbsp;существовало
            </h2>
            <p className="text-muted text-[15px] leading-relaxed mb-4">
              EcoElement — фармацевтическая компания из Новосибирска. Мы разрабатываем продукты на основе хитозана — биосовместимого полимера с уникальными сорбционными свойствами.
            </p>
            <p className="text-muted text-[15px] leading-relaxed mb-8">
              Запатентованная трансдермальная система доставки позволяет активным веществам работать непосредственно в тканях.
            </p>

            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <div key={s.sub} className="bg-surface border border-line rounded-xl p-4">
                  <p className={`font-display text-2xl font-semibold text-ink leading-none ${s.tabular ? 'tabular-nums' : ''}`}>
                    {s.val}
                  </p>
                  <p className="text-[12px] text-muted mt-2">{s.sub}</p>
                </div>
              ))}
            </div>
          </AnimatedReveal>

        {/* Development Timeline */}
        <AnimatedReveal delay={0.1}>
          <div style={{ marginTop: 48, padding: 'clamp(28px,4vw,44px) clamp(20px,4vw,52px)', border: '1px solid rgba(44,62,80,0.08)', borderRadius: 52, background: 'rgba(255,255,255,0.28)' }}>
            <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.44em', textTransform: 'uppercase', color: '#ADC9D6', marginBottom: 28, fontFamily: 'Outfit, sans-serif' }}>
              Наш путь
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'clamp(20px,3vw,36px)' }}>
              {[{y:'2009',e:'Основание лаборатории'},{y:'2014',e:'Первый патент на хитозан'},{y:'2019',e:'Запуск серийного производства'},{y:'2024',e:'Выход на международный рынок'}].map(({y,e}) => (
                <div key={y} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', overflow: 'hidden' }}>
                  <div style={{ width: 3, minHeight: 44, background: '#ADC9D6', borderRadius: 2, marginTop: 6, flexShrink: 0, opacity: 0.6 }} />
                  <div>
                    <div className="font-display" style={{ fontSize: 'clamp(22px, 5vw, 34px)', fontWeight: 300, color: '#ADC9D6', letterSpacing: '-0.03em', lineHeight: 1 }}>{y}</div>
                    <div style={{ fontSize: 12, opacity: 0.48, fontWeight: 400, marginTop: 6, lineHeight: 1.55 }}>{e}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
