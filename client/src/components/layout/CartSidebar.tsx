import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';

export function CartSidebar() {
  const navigate = useNavigate();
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
            className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-surface shadow-elevated z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-line">
              <h2 className="font-display text-[18px] font-semibold text-ink">
                Корзина
                {items.length > 0 && (
                  <span className="text-muted font-normal text-[15px] tabular-nums"> · {items.length}</span>
                )}
              </h2>
              <button onClick={closeCart} className="text-muted hover:text-ink transition-colors p-1" aria-label="Закрыть">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6">
              {items.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-line-strong flex items-center justify-center text-subtle">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <p className="text-muted text-[14px]">Корзина пуста</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex gap-4 p-3 rounded-xl bg-surface-soft border border-line">
                      {item.product.imageUrls[0] ? (
                        <img src={item.product.imageUrls[0]} alt="" className="w-16 h-16 rounded-md object-cover shrink-0" />
                      ) : (
                        <div className="w-16 h-16 rounded-md bg-bg shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[14px] font-medium text-ink truncate">{item.product.name}</h3>
                        <p className="font-display text-[15px] font-semibold text-mint-deep mt-1 tabular-nums">
                          {((item.product.price ?? 0) * item.quantity).toLocaleString('ru-RU')} ₽
                        </p>
                        <div className="flex items-center gap-2 mt-2.5">
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            className="w-7 h-7 rounded-md border border-line-strong flex items-center justify-center text-muted hover:border-mint-deep hover:text-mint-deep transition-colors text-sm"
                            aria-label="Уменьшить"
                          >
                            −
                          </button>
                          <span className="text-[14px] font-medium text-ink w-7 text-center tabular-nums">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            className="w-7 h-7 rounded-md border border-line-strong flex items-center justify-center text-muted hover:border-mint-deep hover:text-mint-deep transition-colors text-sm"
                            aria-label="Увеличить"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id)}
                        className="text-subtle hover:text-danger transition-colors self-start"
                        aria-label="Удалить"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-6 border-t border-line space-y-4">
                <div className="flex justify-between items-baseline">
                  <span className="text-[12px] uppercase tracking-[0.14em] text-muted">Итого</span>
                  <span className="font-display text-2xl font-semibold text-ink tabular-nums">
                    {totalPrice.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
                <button
                  onClick={() => { closeCart(); navigate('/checkout'); }}
                  className="w-full bg-ink text-white font-medium text-[14px] py-3.5 rounded-full hover:bg-mint-darker transition-colors flex items-center justify-center gap-2"
                >
                  Оформить заказ <span aria-hidden="true">↗</span>
                </button>
                <button onClick={clearCart} className="w-full text-center text-[12px] text-subtle hover:text-danger transition-colors">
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
