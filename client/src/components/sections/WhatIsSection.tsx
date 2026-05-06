import { motion } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Check } from '../shared/Icons';

function HexChain() {
  // Хитозановая полимерная цепь · 4 связанных пиранозных кольца
  const hexes = [
    { cx: 90, cy: 140 },
    { cx: 180, cy: 120 },
    { cx: 270, cy: 140 },
    { cx: 360, cy: 120 },
  ];
  const size = 44;

  function vertices(cx: number, cy: number) {
    return Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      return { x: cx + size * Math.cos(angle), y: cy + size * Math.sin(angle) };
    });
  }

  // Build flat list for staggered atom animation
  const allAtoms: { x: number; y: number; hexIdx: number; vertIdx: number }[] = [];
  hexes.forEach((h, hexIdx) => {
    vertices(h.cx, h.cy).forEach((v, vertIdx) => {
      allAtoms.push({ ...v, hexIdx, vertIdx });
    });
  });

  return (
    <svg viewBox="0 0 460 280" className="w-full h-full" aria-hidden="true">
      {/* Decoration · concentric guides */}
      <g stroke="currentColor" fill="none" strokeWidth="0.5" opacity="0.06">
        <circle cx="230" cy="140" r="220" />
        <circle cx="230" cy="140" r="160" />
        <circle cx="230" cy="140" r="100" />
      </g>

      {/* Hex polygons · static outline */}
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
            opacity="0.55"
          />
        );
      })}

      {/* Bonds between hexes · pulse */}
      <motion.g
        stroke="currentColor"
        strokeWidth="1"
        animate={{ opacity: [0.4, 0.9, 0.4] }}
        transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
      >
        <line x1="116" y1="118" x2="154" y2="142" />
        <line x1="206" y1="98" x2="244" y2="118" />
        <line x1="296" y1="118" x2="334" y2="142" />
      </motion.g>

      {/* All atoms · staggered chain pulse */}
      {allAtoms.map((v, i) => (
        <motion.circle
          key={i}
          cx={v.x}
          cy={v.y}
          r="2.4"
          fill="currentColor"
          animate={{
            r: [2.4, 4, 2.4],
            opacity: [0.55, 1, 0.55],
          }}
          transition={{
            duration: 2.4,
            ease: 'easeInOut',
            repeat: Infinity,
            delay: v.hexIdx * 0.4 + v.vertIdx * 0.08,
          }}
        />
      ))}

      {/* Highlighted active group · breathing ring */}
      <motion.circle
        cx="180"
        cy="76"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        animate={{ r: [6, 12, 6], opacity: [0.4, 0.1, 0.4] }}
        transition={{ duration: 3, ease: 'easeInOut', repeat: Infinity }}
      />
      <circle cx="180" cy="76" r="3" fill="currentColor" />

      {/* Coordinate axis · static */}
      <g stroke="currentColor" strokeWidth="0.5" opacity="0.2">
        <line x1="40" y1="240" x2="420" y2="240" />
        <line x1="40" y1="234" x2="40" y2="246" />
        <line x1="135" y1="234" x2="135" y2="246" />
        <line x1="230" y1="234" x2="230" y2="246" />
        <line x1="325" y1="234" x2="325" y2="246" />
        <line x1="420" y1="234" x2="420" y2="246" />
      </g>
      <g
        fill="currentColor"
        opacity="0.4"
        fontSize="9"
        fontFamily="Inter, sans-serif"
        style={{ fontFeatureSettings: '"tnum"' }}
      >
        <text x="40" y="260" textAnchor="middle">C-1</text>
        <text x="135" y="260" textAnchor="middle">C-2</text>
        <text x="230" y="260" textAnchor="middle">C-3</text>
        <text x="325" y="260" textAnchor="middle">C-4</text>
        <text x="420" y="260" textAnchor="middle">C-n</text>
      </g>
    </svg>
  );
}

const features = [
  'Связывает и выводит токсины, тяжёлые металлы',
  'Стимулирует регенерацию тканей',
  'Усиливает иммунитет',
  'Не имеет побочных эффектов',
  'Совместим с любыми лекарствами',
];

export function WhatIsSection() {
  return (
    <section className="py-16 md:py-24 bg-bg">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <AnimatedReveal>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
                Основа формул
              </span>
              <span className="h-px w-10 bg-line-strong" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-ink leading-[1.05] tracking-tight mb-5">
              Что такое хитозан?
            </h2>
            <p className="text-muted text-[15px] leading-relaxed mb-6 max-w-md">
              Биосовместимый полимер, добываемый из панцирей морских ракообразных. Дар океана с уникальными сорбционными и регенеративными свойствами.
            </p>

            <div className="space-y-3 mb-8">
              {features.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="w-5 h-5 shrink-0 rounded-full border border-line-strong flex items-center justify-center text-mint-deep mt-0.5">
                    <Check size={12} />
                  </span>
                  <span className="text-ink text-[14px] leading-relaxed">{item}</span>
                </div>
              ))}
            </div>

            <Link to="/technology">
              <Button variant="outline" arrow>Подробнее о технологии</Button>
            </Link>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15} direction="right">
            <div className="relative">
              <motion.div
                className="aspect-[4/3] rounded-2xl border border-line bg-surface-soft p-8 text-mint-deep overflow-hidden"
                whileInView={{ opacity: 1 }}
              >
                <HexChain />
              </motion.div>
              <div className="absolute -bottom-5 -left-5 bg-surface border border-line rounded-2xl px-5 py-4 hidden md:block">
                <p className="font-display text-[28px] font-semibold text-ink tabular-nums leading-none">10+</p>
                <p className="text-[12px] text-muted mt-1.5">лет исследований</p>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
