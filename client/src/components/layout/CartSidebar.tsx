import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Activity, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';
import { cartPackagingPrice, cartProductsSubtotal, sellingPrice } from '../../content/productPrice.ts';

export function CartSidebar() {
  const navigate  = useNavigate();
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalPrice, clearCart } = useCartStore();
  const productsSubtotal = cartProductsSubtotal(items);
  const packagingPrice = cartPackagingPrice(items);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-[rgba(46,60,86,.35)] backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 200 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col bg-white shadow-[-40px_0_120px_rgba(44,62,80,.08)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-line px-6 py-6 sm:px-8">
              <div>
                <span className="chip chip-ink mb-3">Корзина</span>
                <h2 className="font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
                  Ваш заказ
                </h2>
              </div>
              <button
                onClick={closeCart}
                className="rounded-xl bg-surface-soft p-2.5 text-muted transition-colors hover:text-ink"
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            {/* Items */}
            <div data-lenis-prevent className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-6 sm:px-8">
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag size={52} className="mx-auto mb-4 block opacity-10" />
                  <p className="t-body text-subtle">
                    Корзина пуста. Выберите нужный продукт в каталоге.
                  </p>
                </div>
              ) : (
                items.map((cartItem) => (
                  <motion.div
                    key={cartItem.product.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-4 rounded-xl border border-line p-3 sm:p-4"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-soft text-subtle sm:h-20 sm:w-20">
                      {cartItem.product.imageUrls?.[0]
                        ? <img src={cartItem.product.imageUrls[0]} alt="" className="h-full w-full rounded-xl object-cover" />
                        : <Activity size={22} />
                      }
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="t-body font-medium leading-tight text-ink">{cartItem.product.name}</div>
                      <div className="mt-1.5 text-[15px] font-medium text-accent">
                        {((sellingPrice(cartItem.product) ?? 0) * cartItem.quantity).toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(cartItem.product.id, cartItem.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-strong text-ink transition-colors hover:border-primary hover:text-primary"
                        aria-label="Уменьшить количество"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-[15px] font-semibold text-ink">{cartItem.quantity}</span>
                      <button
                        onClick={() => updateQuantity(cartItem.product.id, cartItem.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-strong text-ink transition-colors hover:border-primary hover:text-primary"
                        aria-label="Увеличить количество"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(cartItem.product.id)}
                      className="p-1 text-subtle transition-colors hover:text-accent"
                      aria-label="Удалить"
                    >
                      <X size={16} />
                    </button>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="flex flex-col gap-4 border-t border-line px-6 py-6 sm:px-8">
                <div className="space-y-2">
                  <div className="flex justify-between text-[14px]"><span className="text-muted">Товары:</span><span>{productsSubtotal.toLocaleString('ru-RU')} ₽</span></div>
                  {packagingPrice > 0 && <div className="flex justify-between text-[14px]"><span className="text-muted">Упаковка на весь заказ:</span><span>{packagingPrice.toLocaleString('ru-RU')} ₽</span></div>}
                  <div className="flex items-end justify-between border-t border-line pt-3"><span className="t-body text-muted">Итого:</span><span className="font-display text-[28px] font-semibold leading-none text-ink sm:text-[32px]">{totalPrice.toLocaleString('ru-RU')} ₽</span></div>
                </div>
                <button
                  onClick={() => { closeCart(); navigate('/checkout'); }}
                  className="btn-m btn-m-red w-full"
                >
                  Оформить заказ
                </button>
                <button
                  onClick={clearCart}
                  className="self-center text-[13px] text-subtle transition-colors hover:text-ink"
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
