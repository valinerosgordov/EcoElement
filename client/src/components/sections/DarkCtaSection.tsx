import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AnimatedReveal } from '../shared/AnimatedReveal';

export function DarkCtaSection() {
  return (
    <section className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <AnimatedReveal>
          <motion.div
            whileHover={{ scale: 1.005 }}
            transition={{ duration: 0.4 }}
            style={{
              background: '#2C3E50',
              borderRadius: 'clamp(24px,5vw,64px)',
              padding: 'clamp(48px, 6vw, 80px) clamp(32px, 5vw, 64px)',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Ghost background icon */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                padding: 32,
                opacity: 0.04,
                transform: 'rotate(15deg)',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            >
              <svg width="280" height="280" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="0.5">
                <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
              </svg>
            </div>

            {/* Subtle accent dot */}
            <motion.div
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                position: 'absolute',
                top: 28,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#FF7F6D',
                boxShadow: '0 0 12px rgba(255,127,109,0.8)',
              }}
            />

            {/* Content */}
            <div style={{ position: 'relative', zIndex: 1, maxWidth: 600, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center' }}>
              {/* Eyebrow */}
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: '0.45em',
                  textTransform: 'uppercase',
                  color: 'rgba(173,201,214,0.7)',
                  fontFamily: 'Outfit, sans-serif',
                }}
              >
                Koltsovo_Science_City
              </div>

              <h2
                className="font-display"
                style={{
                  fontSize: 'clamp(36px, 5.5vw, 80px)',
                  fontWeight: 300,
                  lineHeight: 0.9,
                  letterSpacing: '-0.03em',
                  color: '#fff',
                }}
              >
                Начните{' '}
                <span style={{ opacity: 0.25, fontStyle: 'italic' }}>трансформацию</span>
                <br />сегодня.
              </h2>

              <p
                style={{
                  fontSize: 'clamp(14px, 2vw, 17px)',
                  opacity: 0.42,
                  fontWeight: 300,
                  maxWidth: 420,
                  color: '#fff',
                  lineHeight: 1.7,
                }}
              >
                Выберите интеллектуальный препарат, созданный в сердце российской науки, — и почувствуйте разницу уже с первого курса.
              </p>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Link
                  to="/products"
                  className="no-underline"
                  style={{
                    background: '#fff',
                    color: '#2C3E50',
                    padding: 'clamp(14px,1.5vw,18px) clamp(28px,3vw,40px)',
                    borderRadius: 40,
                    fontWeight: 900,
                    fontSize: 11,
                    letterSpacing: '0.44em',
                    textTransform: 'uppercase',
                    fontFamily: 'Outfit, sans-serif',
                    transition: 'background 0.3s, color 0.3s',
                    boxShadow: '0 16px 52px rgba(0,0,0,0.22)',
                    display: 'inline-block',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#FF7F6D'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#fff'; (e.currentTarget as HTMLElement).style.color = '#2C3E50'; }}
                >
                  В каталог
                </Link>
                <Link
                  to="/technology"
                  className="no-underline"
                  style={{
                    background: 'transparent',
                    color: 'rgba(255,255,255,0.6)',
                    padding: 'clamp(14px,1.5vw,18px) clamp(24px,2.5vw,32px)',
                    borderRadius: 40,
                    fontWeight: 700,
                    fontSize: 11,
                    letterSpacing: '0.3em',
                    textTransform: 'uppercase',
                    fontFamily: 'Outfit, sans-serif',
                    border: '1px solid rgba(255,255,255,0.2)',
                    transition: 'border-color 0.3s, color 0.3s',
                    display: 'inline-block',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.5)'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.2)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)'; }}
                >
                  Технологии
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatedReveal>
      </div>
    </section>
  );
}
