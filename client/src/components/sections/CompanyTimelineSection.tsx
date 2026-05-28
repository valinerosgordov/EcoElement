import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';

const TIMELINE = [
  { year: '2004', title: 'Основание лаборатории', desc: 'Группа учёных Новосибирского Академгородка начинает исследования хитозана как биологически активного вещества.' },
  { year: '2008', title: 'Первый патент', desc: 'Запатентована технология глубокой очистки хитозана медицинской степени чистоты.' },
  { year: '2012', title: 'Клинические испытания', desc: 'Совместно с НИИ СО РАН проведены масштабные клинические испытания препаратов.' },
  { year: '2015', title: 'Первые продукты', desc: 'Выход на рынок первой линейки: энтеросорбенты и суставные комплексы EcoElement.' },
  { year: '2018', title: 'Своё производство', desc: 'Открытие производственного комплекса. Сертификация по стандартам GMP.' },
  { year: '2024', title: 'Новое поколение', desc: 'Запуск линейки косметики и препаратов на основе наноструктурированного хитозана.' },
];

export function CompanyTimelineSection() {
  const [open, setOpen] = useState(false);

  return (
    <section style={{ background: 'var(--color-bg)', padding: 'clamp(48px, 8vw, 96px) 0', borderTop: '1px solid rgba(232,180,188,0.15)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 clamp(20px, 5vw, 64px)' }}>
        <AnimatedReveal>
          <button
            onClick={() => setOpen(v => !v)}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', paddingBottom: 28, textAlign: 'left', gap: 16 }}
            aria-expanded={open}
          >
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--color-coral)', marginBottom: 8 }}>О КОМПАНИИ</div>
              <div style={{ fontSize: 'clamp(22px, 4vw, 34px)', fontWeight: 700, color: 'var(--color-ink)', lineHeight: 1.2 }}>
                Наш путь — 20 лет науки
              </div>
            </div>
            <motion.div
              animate={{ rotate: open ? 45 : 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              style={{ flexShrink: 0, width: 48, height: 48, borderRadius: '50%', border: '1.5px solid var(--color-coral)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-coral)', fontSize: 24 }}
            >
              +
            </motion.div>
          </button>
          <div style={{ height: 1, background: 'var(--color-coral)', opacity: 0.2 }} />
        </AnimatedReveal>

        <AnimatePresence>
          {open && (
            <motion.div
              key="timeline"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div style={{ paddingTop: 48, overflowX: 'auto', paddingBottom: 8 }}>
                <div style={{ position: 'relative', minWidth: 720 }}>
                  {/* Линия */}
                  <div style={{ position: 'absolute', top: 20, left: '8.33%', right: '8.33%', height: 2, background: 'linear-gradient(90deg, var(--color-coral), var(--color-accent))', opacity: 0.3 }} />
                  {/* Карточки */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 0 }}>
                    {TIMELINE.map((item, i) => (
                      <motion.div
                        key={item.year}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08, duration: 0.4 }}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 10px' }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-coral)', marginBottom: 8, letterSpacing: '0.04em' }}>{item.year}</div>
                        <div style={{ width: 14, height: 14, borderRadius: '50%', background: 'var(--color-coral)', border: '3px solid var(--color-bg)', boxShadow: '0 0 0 2px var(--color-coral)', zIndex: 1, marginBottom: 16, flexShrink: 0 }} />
                        <div style={{ background: i % 2 === 0 ? 'var(--color-surface-soft)' : 'transparent', border: '1px solid rgba(232,180,188,0.2)', borderRadius: 12, padding: '14px 12px', width: '100%' }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-ink)', marginBottom: 6, lineHeight: 1.3 }}>{item.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--color-muted)', lineHeight: 1.5 }}>{item.desc}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}