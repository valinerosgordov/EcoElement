import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';

const navItems = [
  {
    label: 'Продукция',
    href: '/products',
    dropdown: [
      { label: 'Здоровье', href: '/products?category=0', description: 'Энтеросорбент, Гель-бальзам' },
      { label: 'Красота', href: '/products?category=1', description: 'Космецевтика нового поколения' },
    ],
  },
  { label: 'Технология', href: '/technology' },
  { label: 'Отзывы', href: '/reviews' },
  { label: 'Доставка', href: '/delivery' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const { toggleMobileMenu, mobileMenuOpen } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const cartItems = useCartStore((s) => s.totalItems);
  const toggleCart = useCartStore((s) => s.toggleCart);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { setDropdownOpen(null); }, [location]);

  const showSolid = scrolled || !isHome;

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
      className={`fixed left-0 right-0 z-50 transition-all duration-500 ${
        showSolid ? 'glass top-0' : 'bg-transparent top-10'
      }`}
    >
      {/* Announcement bar */}
      {!showSolid && (
        <div className="absolute -top-10 left-0 right-0 bg-accent text-white text-center text-[11px] py-2.5 px-4 font-body font-medium tracking-wider uppercase">
          Бесплатная доставка при заказе от 5000 ₽ &nbsp;·&nbsp; Сертификаты GMP и ISO &nbsp;·&nbsp; Консультация бесплатно
        </div>
      )}
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-1 no-underline group">
            <span className={`text-2xl font-heading font-medium tracking-tight transition-colors duration-300 ${showSolid ? 'text-charcoal' : 'text-white'}`}>
              Eco<span className="italic text-accent">Element</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => item.dropdown && setDropdownOpen(item.label)}
                onMouseLeave={() => setDropdownOpen(null)}
              >
                <Link
                  to={item.href}
                  className={`px-4 py-2 text-[13px] font-body font-medium tracking-wide transition-all duration-200 no-underline rounded-full ${
                    showSolid
                      ? location.pathname === item.href ? 'text-accent' : 'text-charcoal/70 hover:text-charcoal'
                      : location.pathname === item.href ? 'text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.dropdown && (
                    <svg className="inline-block w-3 h-3 ml-1 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </Link>

                <AnimatePresence>
                  {item.dropdown && dropdownOpen === item.label && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-elevated border border-border p-2"
                    >
                      {item.dropdown.map((sub) => (
                        <Link
                          key={sub.label}
                          to={sub.href}
                          className="block px-4 py-3 rounded-xl hover:bg-cream transition-colors no-underline"
                        >
                          <span className="block text-sm font-medium text-charcoal">{sub.label}</span>
                          <span className="block text-xs text-warm-gray mt-0.5">{sub.description}</span>
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                to="/cabinet"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all no-underline hidden sm:flex ${
                  showSolid ? 'text-charcoal/50 hover:text-charcoal hover:bg-light-gray' : 'text-white/50 hover:text-white hover:bg-white/10'
                }`}
                title={user?.firstName}
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            ) : (
              <Link
                to="/login"
                className={`hidden sm:inline-flex text-[13px] font-medium px-4 py-2 rounded-full transition-all no-underline ${
                  showSolid ? 'text-charcoal/60 hover:text-charcoal' : 'text-white/50 hover:text-white'
                }`}
              >
                Войти
              </Link>
            )}

            <button
              onClick={toggleCart}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                showSolid ? 'text-charcoal/50 hover:text-charcoal hover:bg-light-gray' : 'text-white/50 hover:text-white hover:bg-white/10'
              }`}
              aria-label="Корзина"
            >
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cartItems > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-accent text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {cartItems}
                </span>
              )}
            </button>

            <button
              onClick={toggleMobileMenu}
              className={`lg:hidden w-10 h-10 rounded-full flex items-center justify-center transition-all ml-1 ${
                showSolid ? 'text-charcoal' : 'text-white'
              }`}
              aria-label="Menu"
            >
              <div className="w-5 h-3.5 flex flex-col justify-between">
                <motion.span animate={mobileMenuOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }} className="block h-[1.5px] w-full bg-current rounded-full origin-center" />
                <motion.span animate={mobileMenuOpen ? { opacity: 0 } : { opacity: 1 }} className="block h-[1.5px] w-3/4 bg-current rounded-full" />
                <motion.span animate={mobileMenuOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }} className="block h-[1.5px] w-full bg-current rounded-full origin-center" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
