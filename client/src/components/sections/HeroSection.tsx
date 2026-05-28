// TODO: заменить на баннер от дизайнера — 1400×1400px

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Plus, Zap, Target } from 'lucide-react';

const item = {
  hidden: { opacity: 0, y: 40, filter: 'blur(10px)' },
  visible: (i: number) => ({
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as [number, number, number, number], delay: i * 0.1 },
  }),
};

function HudTag({ label, style }: { label: string; style?: React.CSSProperties }) {
  return (
    <div className="hud-tag hidden lg:flex" style={style}>
      <div className="hud-tag__dot" />
      <div className="hud-tag__label">{label}</div>
    </div>
  );
}

export function HeroSection() {
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      setMouseX((e.clientX / window.innerWidth  - 0.5) * 30);
      setMouseY((e.clientY / window.innerHeight - 0.5) * 20);
    };
    window.addEventListener('mousemove', handle);
    return () => window.removeEventListener('mousemove', handle);
  }, []);

  return (
    <section
      className="grid-bg"
      style={{
        minHeight: '100vh',
        paddingTop: 'clamp(72px, 10vw, 96px)',
        paddingBottom: 'clamp(40px, 6vw, 80px)',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Wireframe circles */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        <div style={{ position: 'absolute', width: 'min(900px, 140vw)', height: 'min(900px, 140vw)', top: -320, left: -320, border: '1px solid var(--color-accent)', borderRadius: '50%', opacity: .04 }} />
        <div style={{ position: 'absolute', width: 'min(500px, 80vw)', height: 'min(500px, 80vw)', top: '20%', right: '3%', border: '1px solid var(--color-accent)', borderRadius: '50%', opacity: .025 }} />
      </div>

      {/* Floating particles */}
      {Array.from({ length: 12 }, (_, i) => (
        <div
          key={i}
          className="animate-particle"
          style={{
            position: 'absolute',
            left: `${(i * 41 + 7) % 100}%`,
            top: `${(i * 67 + 13) % 100}%`,
            '--dur': `${20 + i * 2.5}s`,
            '--delay': `${i * 1.3}s`,
            pointerEvents: 'none', zIndex: 0,
          } as React.CSSProperties}
        >
          <Plus size={10} style={{ color: 'var(--color-accent)', opacity: .15 }} />
        </div>
      ))}

      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative" style={{ zIndex: 1 }}>
        <div style={{ gap: 'clamp(24px,5vw,72px)', alignItems: 'center' }}
          className="flex flex-col lg:grid lg:grid-cols-[1.3fr_1fr]">

          {/* Image block */}
          <div className="order-2 lg:order-1" style={{ position: 'relative', cursor: 'crosshair' }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
              style={{
                transform: `translate(${-mouseX * 0.45}px, ${-mouseY * 0.45}px)`,
                transition: 'transform 0.6s ease',
                borderRadius: 'clamp(20px, 5vw, 64px)',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,.25)',
                boxShadow: '0 80px 160px -40px rgba(173,201,214,.35)',
                background: '#EAEAEA',
              }}
            >


                            {/* Баннер от дизайнера: /public/images/hero-banner.jpg (1920x900 desktop / 750x750 mobile) */}
              <div style={{ width: '100%', height: 'clamp(260px, 45vw, 640px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #EBF0FA 0%, #FFFFFF 50%, #EBF0FA 100%)' }}>
                <div style={{ textAlign: 'center', opacity: 0.3 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--color-muted)' }}>БАННЕР 1920×900</div>
                </div>
              </div>

              {/* HUD overlay */}
              <div style={{ position: 'absolute', inset: 0, padding: 40, zIndex: 3, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ height: 2, width: 120, background: 'rgba(255,255,255,.3)', marginBottom: 8 }} />
                    <div style={{ fontSize: 10, fontWeight: 900, color: 'rgba(255,255,255,.6)', letterSpacing: '0.45em', textTransform: 'uppercase', fontFamily: 'monospace' }}>
                      ECOELEMENT
                    </div>
                  </div>
                  <div style={{ width: 40, height: 40, border: '1px solid rgba(255,255,255,.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={16} style={{ color: 'rgba(255,255,255,.35)' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div style={{ position: 'relative' }}>
                    <div style={{ width: 56, height: 56, border: '1px solid rgba(255,255,255,.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div className="animate-hud-ring" style={{ position: 'absolute', inset: 6, border: '2px solid var(--color-coral)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                      <Target size={18} style={{ color: 'rgba(255,255,255,.4)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[0, 1, 2].map((i) => (
                      <div key={i} style={{ width: 3, height: 24, background: 'rgba(173,201,214,.6)', borderRadius: 2 }} />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Floating HUD tags */}
            <HudTag label="Deep_Molecular_Purification" style={{ left: '6%',  top: '18%' }} />
            <HudTag label="Cationic_Charge_Tech"        style={{ right: '2%', top: '38%' }} />
            <HudTag label="Nano_Matrix_Synthesis"       style={{ left: '50%', bottom: '14%' }} />
          {/* Ghost BIOS ambient */}
          <div aria-hidden="true" className="hidden lg:block" style={{ position: 'absolute', bottom: -50, left: -10, fontSize: 'min(28vw, 220px)', fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, lineHeight: 1, opacity: 0.015, userSelect: 'none', pointerEvents: 'none', textTransform: 'uppercase', letterSpacing: '-0.05em', zIndex: 0 }}>BIOS</div>
          </div>

          {/* Text block */}
          <motion.div className="order-1 lg:order-2"
            initial="hidden"
            animate="visible"
            style={{ display: 'flex', flexDirection: 'column', gap: 32 }}
          >
            <motion.div custom={0} variants={item} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 36, height: 2, background: 'var(--color-coral)', borderRadius: 1 }} />
              <span className="eyebrow-coral">Новосибирск</span>
            </motion.div>

            <motion.h1
              custom={1} variants={item}
              className="font-display"
              style={{ fontSize: 'clamp(52px, 6.5vw, 100px)', fontWeight: 300, lineHeight: 0.88, letterSpacing: '-0.03em', color: 'var(--color-ink)' }}
            >
              Детокс<br />
              <span style={{ opacity: .2, fontStyle: 'italic' }}>на уровне</span><br />
              клеток.
            </motion.h1>

            <motion.p
              custom={2} variants={item}
              style={{ fontSize: 18, opacity: .48, fontWeight: 300, maxWidth: 400, lineHeight: 1.7 }}
            >
              EcoElement — это результат многолетней работы команды врачей и учёных Новосибирска — по созданию интеллектуальных форм хитозана.
            </motion.p>

            <motion.div custom={3} variants={item} style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <Link to="/products" className="btn-dark no-underline"
                style={{
                  flex: '1 1 180px',
                  padding: '20px 28px',
                  borderRadius: 40,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  boxShadow: '0 16px 50px rgba(255,127,109,.18)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <Zap size={18} style={{ opacity: .4 }} />
                  <span style={{ fontSize: 11, letterSpacing: '0.3em' }}>В КАТАЛОГ</span>
                </div>
                <ArrowUpRight size={16} style={{ opacity: .35 }} />
              </Link>

              <Link to="/technology" className="btn-outline no-underline"
                style={{ flex: '1 1 140px', padding: '20px 24px', borderRadius: 40, textAlign: 'center', fontSize: 10, letterSpacing: '0.25em', textTransform: 'uppercase', opacity: .65 }}
              >
                ТЕХНОЛОГИИ
              </Link>
            </motion.div>

            {/* Mini stats */}
            <motion.div custom={4} variants={item} className="flex flex-row gap-5 pt-3 flex-wrap sm:flex-nowrap">
              {[
                { v: '99.9%', l: 'Эффективность' },
                { v: '0.01μ', l: 'Размер частиц'  },
                { v: '20',    l: 'Патентов'        },
              ].map(({ v, l }) => (
                <div key={l} className="stat-block">
                  <div className="font-display" style={{ fontSize: 28, fontWeight: 300, lineHeight: 1 }}>{v}</div>
                  <div style={{ fontSize: 9, fontWeight: 900, letterSpacing: '0.25em', textTransform: 'uppercase', opacity: .32, marginTop: 6 }}>{l}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
