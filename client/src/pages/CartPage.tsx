import { useEffect } from 'react';
import { api } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { cartPackagingPrice, cartProductsSubtotal, sellingPrice } from '../content/productPrice.ts';
import { useText } from '../store/useTextsStore';
import { DELIVERY_NOTICE_TEXT_KEY, isDeliveryNoticeVisible, parseDeliveryNotice } from '../content/deliveryNotice';

export function CartPage() {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, totalPrice, refreshProducts } = useCartStore();
  const productsSubtotal = cartProductsSubtotal(items);
  const packagingPrice = cartPackagingPrice(items);
  const text = useText();
  const deliveryNotice = parseDeliveryNotice(text(DELIVERY_NOTICE_TEXT_KEY));

  useEffect(() => {
    api.products.getAll().then(refreshProducts).catch(() => {});
  }, [refreshProducts]);

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-8 pb-20 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted mb-8">
            <Link to="/" className="no-underline text-muted hover:text-accent">Главная</Link>
            <span className="mx-2 text-subtle">/</span>
            <span className="text-ink">Корзина</span>
          </nav>

          <h1 className="m-0 mb-10" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>Корзина</h1>

          {items.length === 0 ? (
            <div className="card-m p-12 text-center">
              <p className="t-body text-muted mb-8">В корзине пока пусто</p>
              <Link to="/products" className="btn-m btn-m-primary">Перейти в каталог</Link>
            </div>
          ) : (
            <>
            {isDeliveryNoticeVisible(deliveryNotice) && (
              <div role="status" className="mb-6 rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4 text-ink sm:px-6">
                <p className="m-0 text-sm font-semibold text-primary">Информация о доставке</p>
                <p className="m-1 text-sm leading-relaxed text-ink">{deliveryNotice.message}</p>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
              {/* Items */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="card-m grid grid-cols-[80px_minmax(0,1fr)] items-center gap-4 p-4 sm:flex">
                    <div className="h-20 w-20 sm:h-24 sm:w-24 lg:w-28 lg:h-28 rounded-xl bg-surface-soft overflow-hidden shrink-0">
                      {product.imageUrls[0] && (
                        <img src={product.imageUrls[0]} alt={product.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/products/${product.slug}`} className="no-underline">
                        <p className="text-ink t-body font-medium leading-snug line-clamp-2 hover:text-accent transition-colors">{product.name}</p>
                      </Link>
                      <p className="text-muted text-[13px] mt-1 tabular-nums">{(sellingPrice(product) ?? 0).toLocaleString('ru-RU')} ₽</p>
                    </div>

                    <div className="col-span-2 flex items-center justify-between sm:contents">
                    {/* Quantity */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="w-8 h-8 rounded-full border border-line-strong text-ink flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
                        aria-label="Уменьшить"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-[15px] font-medium tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="w-8 h-8 rounded-full border border-line-strong text-ink flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
                        aria-label="Увеличить"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-24 text-right shrink-0">
                      <p className="font-display text-[16px] font-semibold text-ink tabular-nums">
                        {((sellingPrice(product) ?? 0) * quantity).toLocaleString('ru-RU')} ₽
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="mt-1 inline-flex p-1 text-subtle hover:text-accent transition-colors"
                        aria-label="Удалить"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <aside className="card-m p-6 lg:sticky lg:top-28">
                <h2 className="t-h3 mb-6">Ваш заказ</h2>
                <div className="mb-6 w-full space-y-2">
                  <div className="flex justify-between text-[14px]"><span className="text-muted">Товары:</span><span>{productsSubtotal.toLocaleString('ru-RU')} ₽</span></div>
                  {packagingPrice > 0 && <div className="flex justify-between text-[14px]"><span className="text-muted">Упаковка на весь заказ:</span><span>{packagingPrice.toLocaleString('ru-RU')} ₽</span></div>}
                  <div className="flex justify-between border-t border-line pt-3"><span className="t-body text-muted">Итого:</span><span className="font-display text-[28px] font-semibold text-ink tabular-nums">{totalPrice.toLocaleString('ru-RU')} ₽</span></div>
                </div>
                <button type="button" className="btn-m btn-m-red w-full" onClick={() => navigate('/checkout')}>
                  Оформить заказ
                </button>
                <Link to="/products" className="block text-center text-[13px] text-muted hover:text-accent mt-4 no-underline">
                  Продолжить покупки
                </Link>
              </aside>
            </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
