import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserRound } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { useText } from '../../store/useTextsStore';

const navItems = [
  { label: 'Продукты',   href: '/products' },
  { label: 'Блог',       href: '/blog' },
  { label: 'Для врачей', href: '/doctors' },
  { label: 'Отзывы',     href: '/reviews' },
  { label: 'Сертификаты', href: '/#certificates' },
  { label: 'Доставка',   href: '/delivery' },
];

/** Шапка-плашка по макету: 1896×72, r24, фон #FAFBFF, поля страницы 12px. */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { toggleMobileMenu, mobileMenuOpen } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const cartItems  = useCartStore((s) => s.totalItems);
  const location   = useLocation();
  const t          = useText();

  // Та же проверка роли, что и в CabinetPage
  const isAdmin = isAuthenticated && user?.role === 'Admin';

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handle, { passive: true });
    return () => window.removeEventListener('scroll', handle);
  }, []);

  return (
    <div className="sticky top-3 z-50 shell">
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0,   opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[24px] bg-surface-soft/95 backdrop-blur-xl transition-shadow duration-300"
        style={{ boxShadow: scrolled ? '0 18px 40px -28px rgba(46,60,86,.45)' : 'none' }}
      >
        <div className="flex items-center h-[56px] lg:h-[72px] pl-4 pr-3 lg:pl-5 lg:pr-[18px]">

          {/* Логотип + слоган */}
          <Link to="/" className="flex items-center no-underline shrink-0" aria-label="EcoElement">
            <img src="/images/logo-wordmark.svg" alt="ECO-ELEMENT" className="h-[16px] sm:h-[22px] lg:h-[27px] w-auto" />
          </Link>
          <span className="hidden xl:block h-9 w-px bg-line-strong mx-6" />
          <span className="hidden xl:block font-display font-medium text-[15px] leading-[1.25] text-subtle max-w-[180px] whitespace-pre-line">
            {t('header.slogan')}
          </span>

          {/* Навигация — прижата вправо, как в макете */}
          <nav className="hidden lg:flex items-center gap-6 ml-auto mr-8">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`no-underline text-[17px] xl:text-[20px] font-medium transition-colors ${
                    active ? 'text-primary' : 'text-muted hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Иконки */}
          <div className="flex items-center gap-2 lg:gap-3 ml-auto lg:ml-0">
            {/* Быстрый вход в админку — только для роли Admin, только на десктопе
                (на мобильных пункт есть в MobileMenu, чтобы не переполнять шапку на 375px).
                Обёртка span — .btn-m лежит в @layer utilities и перебивает `hidden`. */}
            {isAdmin && (
              <span className="hidden lg:block">
                <Link to="/admin" className="btn-m btn-m-primary btn-m-sm no-underline whitespace-nowrap" title="Админ-панель">
                  Админка
                </Link>
              </span>
            )}

            <Link
              to="/cart"
              className="relative w-9 h-9 flex items-center justify-center no-underline text-primary hover:text-primary-dark transition-colors"
              aria-label="Корзина"
            >
              <svg className="w-[26px] h-[26px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12l1.2 13.2A1.8 1.8 0 0 1 17.4 22H6.6a1.8 1.8 0 0 1-1.8-1.8L6 7z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>
              {cartItems > 0 && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[12px] font-medium flex items-center justify-center"
                  style={{ background: '#5B6DFF' }}
                >
                  {cartItems}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/cabinet' : '/login'}
              className="flex w-9 h-9 items-center justify-center rounded-full no-underline text-primary hover:text-primary-dark transition-colors"
              title={isAuthenticated ? (user?.firstName ?? 'Личный кабинет') : 'Войти'}
              aria-label={isAuthenticated ? 'Личный кабинет' : 'Войти'}
            >
              <UserRound className="w-[26px] h-[26px]" strokeWidth={1.7} />
            </Link>

            {/* Кнопка «Меню» — мобильная версия (в макете это синяя плашка) */}
            <span className="lg:hidden">
              <button
                onClick={toggleMobileMenu}
                className="btn-m btn-m-primary btn-m-sm"
                aria-label="Меню"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? 'Закрыть' : 'Меню'}
              </button>
            </span>
          </div>

        </div>
      </motion.header>
    </div>
  );
}
