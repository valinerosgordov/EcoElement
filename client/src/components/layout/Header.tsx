import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';

const navItems = [
  { label: 'Продукция', href: '/products' },
  { label: 'Технология', href: '/technology' },
  { label: 'Отзывы', href: '/reviews' },
  { label: 'Доставка', href: '/delivery' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { toggleMobileMenu, mobileMenuOpen } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const cartItems = useCartStore((s) => s.totalItems);
  const toggleCart = useCartStore((s) => s.toggleCart);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-bg/85 backdrop-blur-xl border-b border-line'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo · split-color text wordmark (у компании нет настоящего brand image) */}
          <Link to="/" className="flex items-center no-underline group" aria-label="EcoElement">
            <span className="font-display text-[18px] lg:text-[19px] font-semibold tracking-tight leading-none">
              <span className="text-mint-deep">Eco</span><span className="text-ink">Element</span>
            </span>
          </Link>

          {/* Desktop nav · pipes-style */}
          <nav className="hidden lg:flex items-center">
            {navItems.map((item, i) => {
              const isActive = location.pathname.startsWith(item.href);
              return (
                <div key={item.label} className="flex items-center">
                  <Link
                    to={item.href}
                    className={`px-4 py-2 text-[11px] tracking-[0.16em] uppercase font-medium transition-colors duration-200 no-underline ${
                      isActive ? 'text-ink' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </Link>
                  {i < navItems.length - 1 && (
                    <span className="text-ink/30 select-none text-[11px]">|</span>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right cluster */}
          <div className="flex items-center gap-1">
            {isAuthenticated ? (
              <Link
                to="/cabinet"
                className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full text-ink/60 hover:text-ink hover:bg-ink/5 transition-all no-underline"
                title={user?.firstName}
              >
                <svg className="w-[17px] h-[17px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex text-[11px] uppercase tracking-[0.16em] font-medium px-4 py-2 text-muted hover:text-ink transition-colors no-underline"
              >
                Войти
              </Link>
            )}

            <button
              onClick={toggleCart}
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-ink/60 hover:text-ink hover:bg-ink/5 transition-all"
              aria-label="Корзина"
            >
              <svg className="w-[17px] h-[17px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cartItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-mint-deep text-white text-[9px] font-medium rounded-full flex items-center justify-center tabular-nums">
                  {cartItems}
                </span>
              )}
            </button>

            <button
              onClick={toggleMobileMenu}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-ink ml-1"
              aria-label="Menu"
            >
              <div className="w-4 h-3 flex flex-col justify-between">
                <motion.span animate={mobileMenuOpen ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} className="block h-px w-full bg-current rounded-full origin-center" />
                <motion.span animate={mobileMenuOpen ? { opacity: 0 } : { opacity: 1 }} className="block h-px w-3/4 bg-current rounded-full" />
                <motion.span animate={mobileMenuOpen ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} className="block h-px w-full bg-current rounded-full origin-center" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
