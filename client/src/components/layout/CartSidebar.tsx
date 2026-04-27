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
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-sage/20">
              <h2 className="font-heading text-lg font-bold text-charcoal">
                Корзина ({items.length})
              </h2>
              <button onClick={closeCart} className="text-warm-gray hover:text-charcoal transition-colors p-1">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6">
              {items.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="w-12 h-12 text-sage-dark/40 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-warm-gray text-sm">Корзина пуста</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex gap-4 p-3 rounded-xl bg-cream/40">
                      {item.product.imageUrls[0] ? (
                        <img src={item.product.imageUrls[0]} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-sage/20 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-charcoal truncate">{item.product.name}</h3>
                        <p className="text-sm text-forest font-medium mt-1">
                          {((item.product.price ?? 0) * item.quantity).toLocaleString('ru-RU')} ₽
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            className="w-7 h-7 rounded-lg border border-sage/40 flex items-center justify-center text-warm-gray hover:border-forest hover:text-forest transition-colors text-sm"
                          >
                            -
                          </button>
                          <span className="text-sm font-medium text-charcoal w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            className="w-7 h-7 rounded-lg border border-sage/40 flex items-center justify-center text-warm-gray hover:border-forest hover:text-forest transition-colors text-sm"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id)}
                        className="text-warm-gray/50 hover:text-red-500 transition-colors self-start"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-6 border-t border-sage/20 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-warm-gray">Итого</span>
                  <span className="text-xl font-heading font-bold text-charcoal">
                    {totalPrice.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
                <button
                  onClick={() => { closeCart(); navigate('/checkout'); }}
                  className="w-full bg-charcoal text-white font-body font-medium uppercase tracking-wide text-sm py-3 rounded-full hover:bg-primary-light transition-colors"
                >
                  Оформить заказ
                </button>
                <button onClick={clearCart} className="w-full text-center text-xs text-warm-gray hover:text-red-500 transition-colors">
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
