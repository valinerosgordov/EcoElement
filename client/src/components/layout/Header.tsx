import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';

const navItems = [
  { label: 'Продукты',   href: '/products' },
  { label: 'Блог',       href: '/blog' },
  { label: 'Для врачей', href: '/doctors' },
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
          <Link to="/" className="flex items-center gap-4 no-underline group" aria-label="EcoElement">
            <span
              className="font-display"
              style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.02em', color: 'var(--color-accent)', lineHeight: 1, textTransform: 'uppercase' }}
            >
              ECO-ELEMENT
            </span>
            <span className="hidden md:block text-subtle text-[11px] leading-[1.25] max-w-[140px] pl-4 border-l border-line-strong">
              Сибирское качество<br />в каждой молекуле
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`no-underline px-4 py-2 text-[15px] font-medium rounded-full transition-colors ${
                    active ? 'text-accent' : 'text-ink/80 hover:text-accent'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right cluster */}
          <div className="flex items-center gap-1.5">
            {/* Cart icon + count badge */}
            <button
              onClick={toggleCart}
              className="relative w-10 h-10 flex items-center justify-center rounded-full text-ink hover:text-accent transition-colors"
              aria-label="Корзина"
            >
              <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6zM3 6h18M16 10a4 4 0 0 1-8 0" />
              </svg>
              {cartItems > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[11px] font-semibold flex items-center justify-center"
                >
                  {cartItems}
                </span>
              )}
            </button>

            {/* Auth */}
            {isAuthenticated ? (
              <Link
                to="/cabinet"
                className="hidden sm:flex w-10 h-10 items-center justify-center rounded-full no-underline text-ink hover:text-accent transition-colors"
                title={user?.firstName}
              >
                <svg className="w-[21px] h-[21px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex no-underline text-[15px] font-medium text-ink/80 hover:text-accent px-3 py-2 transition-colors"
              >
                Войти
              </Link>
            )}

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
