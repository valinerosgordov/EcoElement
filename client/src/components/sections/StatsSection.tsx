import { useEffect, useRef, useState } from 'react';
import { AnimatedReveal } from '../shared/AnimatedReveal';

interface Stat { value: number; suffix: string; label: string; unit: string; isFloat?: boolean; }

const STATS: Stat[] = [
  { value: 99.9, suffix: '%',  label: 'Эффективность', unit: 'Лаб. испытания', isFloat: true },
  { value: 2.5,  suffix: 'k', label: 'Мр/моль',       unit: 'Удельная сорбция', isFloat: true },
  { value: 0.01, suffix: '',   label: 'Микрон',         unit: 'Размер частиц', isFloat: true },
  { value: 20,   suffix: '',   label: 'Патентов',       unit: 'Интеллект. база' },
];

function AnimCounter({ value, suffix, isFloat }: { value: number; suffix: string; isFloat?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);
  const [display, setDisplay] = useState('0');
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          setStarted(true);
          obs.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    let frame = 0;
    const total = 64;
    const tick = () => {
      frame++;
      const ease = 1 - Math.pow(1 - frame / total, 4);
      const cur = value * ease;
      setDisplay(isFloat ? cur.toFixed(value < 1 ? 2 : 1) : String(Math.round(cur)));
      if (frame < total) requestAnimationFrame(tick);
      else setDisplay(isFloat ? value.toFixed(value < 1 ? 2 : 1) : String(value));
    };
    requestAnimationFrame(tick);
  }, [isFloat, started, value]);

  return <span ref={ref}>{display}{suffix}</span>;
}

export function StatsSection() {
  return (
    <section
      style={{
        borderTop: '1px solid rgba(44,62,80,0.08)',
        borderBottom: '1px solid rgba(44,62,80,0.08)',
        padding: 'clamp(36px,6vw,56px) 0',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 40,
          }}
        >
          {STATS.map(({ value, suffix, label, unit, isFloat }, i) => (
            <AnimatedReveal key={label} delay={i * 0.08}>
              <div
                style={{
                  paddingLeft: 18,
                  borderLeft: '3px solid rgba(173,201,214,0.6)',
                }}
              >
                <div
                  className="font-display"
                  style={{
                    fontSize: 'clamp(36px, 4vw, 56px)',
                    fontWeight: 300,
                    letterSpacing: '-0.04em',
                    lineHeight: 1,
                    color: 'var(--color-ink, #2C3E50)',
                  }}
                >
                  <AnimCounter value={value} suffix={suffix} isFloat={isFloat} />
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: '0.32em',
                    textTransform: 'uppercase',
                    opacity: 0.32,
                    marginTop: 10,
                    fontFamily: 'Outfit, sans-serif',
                  }}
                >
                  {label}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 5,
                    opacity: 0.2,
                  }}
                >
                  <div style={{ width: 14, height: 1, background: 'currentColor' }} />
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.2em',
                    }}
                  >
                    {unit}
                  </span>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
