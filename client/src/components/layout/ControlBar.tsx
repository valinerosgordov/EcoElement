import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, ShoppingBag, FlaskConical, Info, Mail } from 'lucide-react';
import { Activity } from 'lucide-react';

const items = [
  { path: '/',           icon: Home,         label: 'Home'   },
  { path: '/products',   icon: ShoppingBag,  label: 'Shop'   },
  { path: '/technology', icon: FlaskConical,  label: 'Tech'   },
  { path: '/reviews',    icon: Info,         label: 'Info'   },
  { path: '/delivery',   icon: Mail,         label: 'More'   },
];

export function ControlBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const current = items.find(i =>
    i.path === '/' ? pathname === '/' : pathname.startsWith(i.path)
  )?.path ?? '/';

  return (
    <motion.div
      initial={{ y: 120, x: '-50%' }}
      animate={{ y: 0 }}
      transition={{ delay: 0.6, type: 'spring', stiffness: 45, damping: 14 }}
      className="fixed bottom-6 left-1/2 z-50"
      style={{ translateX: '-50%' }}
    >
      <div
        style={{
          background: 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(40px)',
          WebkitBackdropFilter: 'blur(40px)',
          border: '1px solid rgba(44,62,80,0.10)',
          borderRadius: 52,
          padding: '12px 24px',
          boxShadow: '0 12px 48px rgba(44,62,80,0.10)',
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        {/* Nav items */}
        <div style={{ display: 'flex', gap: 18, paddingRight: 20, borderRight: '1px solid rgba(44,62,80,0.08)' }}>
          {items.map(({ path, icon: Icon, label }) => {
            const active = current === path;
            return (
              <div
                key={path}
                onClick={() => navigate(path)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                  cursor: 'pointer',
                  color: active ? 'var(--color-coral, #FF7F6D)' : 'var(--color-ink, #2C3E50)',
                  opacity: active ? 1 : 0.25,
                  transition: 'opacity 0.2s, color 0.2s',
                  position: 'relative',
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.opacity = '0.7'; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.opacity = '0.25'; }}
              >
                <motion.div
                  animate={{ rotate: active ? 45 : 0, scale: active ? 1.18 : 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Icon size={17} />
                </motion.div>
                <span style={{ fontSize: 7, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.18em', fontFamily: 'Outfit, sans-serif' }}>
                  {label}
                </span>
                {active && (
                  <motion.div
                    layoutId="ctrl-dot"
                    style={{
                      position: 'absolute',
                      bottom: -7,
                      width: 5,
                      height: 5,
                      background: '#FF7F6D',
                      borderRadius: '50%',
                      boxShadow: '0 0 8px rgba(255,127,109,0.9)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Activity size={10} style={{ color: '#FF7F6D', opacity: 0.65 }} />
          </motion.div>
          <div>
            <div style={{
              fontSize: 8,
              fontFamily: 'monospace',
              color: '#FF7F6D',
              opacity: 0.55,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              lineHeight: 1.3,
            }}>
              Node_Active
            </div>
            <div style={{
              fontSize: 7,
              fontFamily: 'monospace',
              opacity: 0.18,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
            }}>
              Ref: S-V2.0
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
