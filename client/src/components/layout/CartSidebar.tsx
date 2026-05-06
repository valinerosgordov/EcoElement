import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Activity, ShoppingBag } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';

export function CartSidebar() {
  const navigate  = useNavigate();
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalPrice, clearCart } = useCartStore();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            style={{ position: 'fixed', inset: 0, background: 'rgba(235,245,249,.65)', backdropFilter: 'blur(10px)', zIndex: 50 }}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 200 }}
            style={{
              position: 'fixed', right: 0, top: 0,
              height: '100%', width: '100%', maxWidth: 460,
              background: '#fff',
              boxShadow: '-40px 0 120px rgba(44,62,80,.08)',
              zIndex: 50,
              display: 'flex', flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div style={{ padding: '32px 36px', borderBottom: '1px solid var(--color-line)', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.35em', color: 'var(--color-accent-dark)', marginBottom: 6 }}>
                  Cart_Module
                </div>
                <h2 className="font-display" style={{ fontSize: 34, fontWeight: 300, letterSpacing: '-0.02em' }}>
                  Ваш заказ
                </h2>
              </div>
              <button
                onClick={closeCart}
                style={{ padding: '10px 14px', borderRadius: 14, border: 'none', background: 'var(--color-bg)', cursor: 'pointer', color: 'var(--color-muted)', transition: 'color .2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-ink)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-muted)')}
                aria-label="Закрыть"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Items */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 36px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {items.length === 0 ? (
                <div style={{ padding: '60px 0', textAlign: 'center' }}>
                  <ShoppingBag size={52} style={{ opacity: .1, display: 'block', margin: '0 auto 16px' }} />
                  <p style={{ opacity: .4, fontWeight: 300, fontSize: 14 }}>
                    Корзина пуста. Выберите нужный препарат в каталоге.
                  </p>
                </div>
              ) : (
                items.map((cartItem) => (
                  <motion.div
                    key={cartItem.product.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      display: 'flex', gap: 16, alignItems: 'center',
                      padding: '18px 20px',
                      border: '1px solid var(--color-line-strong)',
                      borderRadius: 36,
                      transition: 'border-color .2s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-line-strong)')}
                  >
                    <div style={{ width: 48, height: 48, borderRadius: 18, background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent-dark)', flexShrink: 0 }}>
                      {cartItem.product.imageUrls?.[0]
                        ? <img src={cartItem.product.imageUrls[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 18 }} />
                        : <Activity size={20} />
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-display" style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>{cartItem.product.name}</div>
                      <div style={{ fontSize: 9, textTransform: 'uppercase', opacity: .28, letterSpacing: '0.2em', marginTop: 2, fontFamily: 'monospace' }}>
                        {cartItem.product.slug ?? 'ECO-REF'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button onClick={() => updateQuantity(cartItem.product.id, cartItem.quantity - 1)}
                        style={{ width: 28, height: 28, borderRadius: 10, border: '1px solid var(--color-line-strong)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, transition: 'border-color .2s' }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-line-strong)')}
                      >−</button>
                      <span style={{ fontSize: 13, fontWeight: 700, width: 22, textAlign: 'center' }}>{cartItem.quantity}</span>
                      <button onClick={() => updateQuantity(cartItem.product.id, cartItem.quantity + 1)}
                        style={{ width: 28, height: 28, borderRadius: 10, border: '1px solid var(--color-line-strong)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, transition: 'border-color .2s' }}
                        onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                        onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-line-strong)')}
                      >+</button>
                    </div>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, minWidth: 72, textAlign: 'right' }}>
                      {((cartItem.product.price ?? 0) * cartItem.quantity).toLocaleString('ru-RU')} ₽
                    </div>
                    <button onClick={() => removeItem(cartItem.product.id)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-subtle)', padding: 4, transition: 'color .2s' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--color-danger)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--color-subtle)')}
                      aria-label="Удалить"
                    >
                      <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div style={{ padding: '24px 36px', borderTop: '1px solid var(--color-line)', display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.3em', opacity: .35 }}>Total_Order</span>
                  <span className="font-mono" style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1 }}>
                    {totalPrice.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
                <button
                  onClick={() => { closeCart(); navigate('/checkout'); }}
                  className="btn-dark"
                  style={{ width: '100%', padding: '18px', borderRadius: 36, fontSize: 11, letterSpacing: '0.4em', textTransform: 'uppercase', boxShadow: '0 16px 50px rgba(44,62,80,.18)' }}
                >
                  Перейти к оформлению
                </button>
                <button onClick={clearCart}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 11, opacity: .35, transition: 'color .2s', color: 'var(--color-ink)' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-danger)'; e.currentTarget.style.opacity = '1'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--color-ink)'; e.currentTarget.style.opacity = '.35'; }}
                >
                  Очистить корзину
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
