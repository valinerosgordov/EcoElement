import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';

const navItems = [
  { label: 'Препараты',  href: '/products' },
  { label: 'Технология', href: '/technology' },
  { label: 'Отзывы',     href: '/reviews' },
  { label: 'Доставка',   href: '/delivery' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { toggleMobileMenu, mobileMenuOpen } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const cartItems  = useCartStore((s) => s.totalItems);
  const toggleCart = useCartStore((s) => s.toggleCart);
  const location   = useLocation();

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handle, { passive: true });
    return () => window.removeEventListener('scroll', handle);
  }, []);

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0,   opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'glass' : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-16 lg:h-20">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 no-underline group" aria-label="EcoElement">
            <div
              className="animate-spin-slow"
              style={{
                width: 38, height: 38,
                border: '2px solid var(--color-accent)',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'border-color .3s',
              }}
            >
              <Activity size={15} style={{ color: 'var(--color-accent-dark)' }} />
            </div>
            <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.38em', textTransform: 'uppercase', lineHeight: 1 }}>
              ECO-ELEMENT
              <span style={{ color: 'var(--color-coral)', fontWeight: 300 }}>.BIO</span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className="no-underline"
                  style={{
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: '0.3em',
                    textTransform: 'uppercase',
                    padding: '8px 18px',
                    borderLeft: '1px solid var(--color-line-strong)',
                    color: active ? 'var(--color-accent-dark)' : 'var(--color-muted)',
                    opacity: active ? 1 : 0.7,
                    transition: 'color .2s, opacity .2s',
                  }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.color = 'var(--color-accent-dark)';
                    (e.target as HTMLElement).style.opacity = '1';
                  }}
                  onMouseLeave={(e) => {
                    if (!active) {
                      (e.target as HTMLElement).style.color = 'var(--color-muted)';
                      (e.target as HTMLElement).style.opacity = '0.7';
                    }
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right cluster */}
          <div className="flex items-center gap-2">
            {/* Session indicator — desktop only */}
            <div className="hidden xl:flex flex-col items-end mr-3">
              <div style={{ fontSize: 8, fontFamily: 'monospace', opacity: .25, textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                Global_Protocol
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-accent-dark)' }}>
                ACTIVE_SESSION: 4.0.1
              </div>
            </div>

            {/* Auth */}
            {isAuthenticated ? (
              <Link
                to="/cabinet"
                className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full no-underline"
                style={{ color: 'var(--color-muted)', transition: 'color .2s, background .2s' }}
                title={user?.firstName}
                onMouseEnter={(e) => { const t = e.currentTarget; t.style.color = 'var(--color-ink)'; t.style.background = 'rgba(44,62,80,.06)'; }}
                onMouseLeave={(e) => { const t = e.currentTarget; t.style.color = 'var(--color-muted)'; t.style.background = 'transparent'; }}
              >
                <svg className="w-[17px] h-[17px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex no-underline"
                style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.2em', fontWeight: 900, padding: '8px 16px', color: 'var(--color-muted)', transition: 'color .2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-ink)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
              >
                Войти
              </Link>
            )}

            {/* Cart */}
            <button
              onClick={toggleCart}
              className="btn-dark"
              style={{
                padding: '10px 22px',
                borderRadius: 40,
                fontSize: 10,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
                position: 'relative',
                boxShadow: '0 8px 28px rgba(255,127,109,.15)',
              }}
              aria-label="Корзина"
            >
              КОРЗИНА ({cartItems})
              {cartItems > 0 && (
                <span
                  className="animate-pulse-glow"
                  style={{
                    position: 'absolute', top: -3, right: -3,
                    width: 14, height: 14, background: 'var(--color-coral)',
                    borderRadius: '50%', fontSize: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  !
                </span>
              )}
            </button>

            {/* Mobile hamburger */}
            <button
              onClick={toggleMobileMenu}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center ml-1"
              style={{ color: 'var(--color-ink)' }}
              aria-label="Menu"
            >
              <div className="w-4 h-3 flex flex-col justify-between">
                <motion.span animate={mobileMenuOpen ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }}  className="block h-px w-full bg-current rounded-full origin-center" />
                <motion.span animate={mobileMenuOpen ? { opacity: 0 }         : { opacity: 1 }}       className="block h-px w-3/4 bg-current rounded-full" />
                <motion.span animate={mobileMenuOpen ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} className="block h-px w-full bg-current rounded-full origin-center" />
              </div>
            </button>
          </div>

        </div>
      </div>
    </motion.header>
  );
}
