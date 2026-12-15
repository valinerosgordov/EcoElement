import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';

const menuItems = [
  { label: 'Продукты',   href: '/products' },
  { label: 'Блог',       href: '/blog' },
  { label: 'Для врачей', href: '/doctors' },
  { label: 'Отзывы',     href: '/reviews' },
  { label: 'Сертификаты', href: '/certificates' },
  { label: 'Доставка',   href: '/delivery' },
];

/** Мобильное меню — правая шторка с логотипом и ссылками (макет «Меню Mobile»). */
export function MobileMenu() {
  const { mobileMenuOpen, closeMobileMenu } = useUIStore();
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  // Та же проверка роли, что и в CabinetPage
  const isAdmin = isAuthenticated && user?.role === 'Admin';

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  return (
    <AnimatePresence>
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] lg:hidden"
        >
          <div className="absolute inset-0 bg-ink/25" onClick={closeMobileMenu} />

          <motion.nav
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            data-lenis-prevent
            className="absolute inset-y-0 right-0 w-[78%] max-w-[320px] bg-white px-6 pt-7 pb-10 overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <img src="/images/logo-wordmark.svg" alt="ECO-ELEMENT" className="h-[18px] w-auto" />
                <p className="font-display font-medium text-[15px] leading-[1.25] text-subtle mt-3 m-0">
                  Сибирское качество<br />в каждой молекуле
                </p>
              </div>
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Закрыть меню"
                className="text-accent bg-transparent border-none cursor-pointer p-1"
              >
                <X size={26} strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-8 flex flex-col">
              {menuItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={closeMobileMenu}
                  className={`no-underline py-4 text-[22px] font-medium transition-colors ${
                    location.pathname.startsWith(item.href) ? 'text-primary' : 'text-muted hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={closeMobileMenu}
                  className={`no-underline py-4 text-[22px] font-medium transition-colors ${
                    location.pathname.startsWith('/admin') ? 'text-primary' : 'text-muted hover:text-primary'
                  }`}
                >
                  Админ-панель
                </Link>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-line flex flex-col gap-3">
              {isAuthenticated ? (
                <Link to="/cabinet" onClick={closeMobileMenu} className="no-underline t-body-lg text-muted hover:text-primary">
                  Личный кабинет
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={closeMobileMenu} className="no-underline t-body-lg text-muted hover:text-primary">
                    Войти
                  </Link>
                  <Link to="/register" onClick={closeMobileMenu} className="no-underline t-body-lg text-primary">
                    Регистрация
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-line flex flex-col gap-2">
              <a href="tel:+79853949091" className="no-underline t-body text-muted">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="no-underline t-body text-muted">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="no-underline t-body text-muted">ecoelement@inbox.ru</a>
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
