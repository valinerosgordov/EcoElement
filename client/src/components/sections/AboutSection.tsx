import { AnimatedReveal } from '../shared/AnimatedReveal';

function OrbitalDiagram() {
  // R&D ядро + 4 орбиты-препарата
  return (
    <svg viewBox="0 0 460 360" className="w-full h-full" aria-hidden="true">
      {/* Концентрические орбиты */}
      <g fill="none" stroke="currentColor" strokeWidth="0.5">
        <ellipse cx="230" cy="180" rx="200" ry="80" opacity="0.08" />
        <ellipse cx="230" cy="180" rx="160" ry="64" opacity="0.12" />
        <ellipse cx="230" cy="180" rx="120" ry="48" opacity="0.18" />
        <ellipse cx="230" cy="180" rx="80" ry="32" opacity="0.24" />
      </g>

      {/* 4 узла-препарата на разных орбитах */}
      <g>
        {/* Препарат 1 — внешняя орбита */}
        <circle cx="40" cy="180" r="6" fill="currentColor" />
        <circle cx="40" cy="180" r="14" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
        {/* Препарат 2 */}
        <circle cx="370" cy="220" r="5" fill="currentColor" />
        <circle cx="370" cy="220" r="12" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
        {/* Препарат 3 */}
        <circle cx="350" cy="148" r="5" fill="currentColor" />
        <circle cx="350" cy="148" r="12" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
        {/* Препарат 4 */}
        <circle cx="110" cy="212" r="4" fill="currentColor" />
        <circle cx="110" cy="212" r="10" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
      </g>

      {/* Центральное ядро · R&D */}
      <g>
        <circle cx="230" cy="180" r="44" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
        <circle cx="230" cy="180" r="32" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.4" />
        <circle cx="230" cy="180" r="20" fill="currentColor" opacity="0.08" />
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
      </g>

      {/* Пунктирные связи ядро → орбиты */}
      <g stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 3" opacity="0.3">
        <line x1="186" y1="180" x2="54" y2="180" />
        <line x1="274" y1="180" x2="356" y2="216" />
        <line x1="266" y1="166" x2="338" y2="150" />
        <line x1="194" y1="190" x2="120" y2="208" />
      </g>

      {/* Coordinate ticks снизу */}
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
              Препараты, которых раньше не&nbsp;существовало
            </h2>
            <p className="text-muted text-[15px] leading-relaxed mb-4">
              EcoElement — фармацевтическая компания из Новосибирска. Мы разрабатываем препараты на основе хитозана — биосовместимого полимера с уникальными сорбционными свойствами.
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
        </div>
      </div>
    </section>
  );
}
