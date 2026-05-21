import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, ShoppingBag, Newspaper, FlaskConical, Star, Truck } from 'lucide-react';

const items = [
  { path: '/',           icon: Home,         label: 'Главная'  },
  { path: '/products',   icon: ShoppingBag,  label: 'Продукты'  },
  { path: '/blog',       icon: Newspaper,    label: 'Блог'  },
  { path: '/technology', icon: FlaskConical, label: 'Технология'    },
  { path: '/reviews',    icon: Star,         label: 'Отзывы'   },
  { path: '/delivery',   icon: Truck,        label: 'Доставка' },
];

export function ControlBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const current = items.find(i =>
    i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)
  )?.path ?? '/';

  return (
    /* Только на мобилке — lg:hidden */
    <div className="lg:hidden" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50 }}>
      {/* Safe area + backdrop */}
      <div
        style={{
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          borderTop: '1px solid rgba(44,62,80,0.08)',
          paddingBottom: 'env(safe-area-inset-bottom, 8px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            padding: '10px 8px 6px',
          }}
        >
          {items.map(({ path, icon: Icon, label }) => {
            const active = current === path;
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                  cursor: 'pointer',
                  border: 'none',
                  background: 'transparent',
                  padding: '4px 12px',
                  borderRadius: 16,
                  color: active ? '#C8171C' : '#2C3E50',
                  opacity: active ? 1 : 0.35,
                  transition: 'opacity 0.2s, color 0.2s',
                  position: 'relative',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <Icon size={20} />
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    fontFamily: 'Outfit, sans-serif',
                    letterSpacing: '0.02em',
                    lineHeight: 1,
                  }}
                >
                  {label}
                </span>
                {active && (
                  <motion.div
                    layoutId="ctrl-dot"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 20,
                      height: 2,
                      background: '#C8171C',
                      borderRadius: 1,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
