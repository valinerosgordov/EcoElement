import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useUIStore } from '../../store/useUIStore';
import { useAuthStore } from '../../store/useAuthStore';

const menuItems = [
  { label: 'Главная', href: '/' },
  { label: 'Продукты', href: '/products' },
  { label: 'Блог', href: '/blog' },
  { label: 'Для врачей', href: '/doctors' },
  { label: 'Отзывы', href: '/reviews' },
  { label: 'Доставка', href: '/delivery' },
];

export function MobileMenu() {
  const { mobileMenuOpen, closeMobileMenu } = useUIStore();

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();

  return (
    <AnimatePresence>
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-40 lg:hidden"
        >
          <div className="absolute inset-0 bg-white" onClick={closeMobileMenu} />

          <motion.nav
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute inset-0 pt-28 px-6 bg-white"
          >
            <div className="space-y-1 mb-8">
              {menuItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={closeMobileMenu}
                  className={`block text-lg font-medium py-3 px-4 rounded-lg no-underline transition-colors ${
                    location.pathname === item.href
                      ? 'text-primary bg-light-gray'
                      : 'text-charcoal hover:bg-light-gray'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-1">
              {isAuthenticated ? (
                <Link to="/cabinet" onClick={closeMobileMenu} className="block text-lg font-medium py-3 px-4 rounded-lg text-charcoal hover:bg-light-gray no-underline">
                  Личный кабинет
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={closeMobileMenu} className="block text-lg font-medium py-3 px-4 rounded-lg text-charcoal hover:bg-light-gray no-underline">
                    Войти
                  </Link>
                  <Link to="/register" onClick={closeMobileMenu} className="block text-lg font-medium py-3 px-4 rounded-lg text-primary hover:bg-light-gray no-underline">
                    Регистрация
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-border px-4">
              <a href="tel:+79853949091" className="block text-sm text-warm-gray no-underline mb-1">+7 (985) 394-90-91</a>
              <a href="tel:+79858770058" className="block text-sm text-warm-gray no-underline mb-1">+7 (985) 877-00-58</a>
              <a href="mailto:ecoelement@inbox.ru" className="block text-sm text-warm-gray no-underline">ecoelement@inbox.ru</a>
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
