import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useCartStore } from '../store/useCartStore';

export function CartPage() {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, totalPrice } = useCartStore();

  return (
    <main className="min-h-screen bg-bg">
      <section className="pt-32 pb-20 md:pt-40">
        <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-12">
          <nav className="text-[13px] text-muted mb-6">
            <Link to="/" className="no-underline text-muted hover:text-accent">Главная</Link>
            <span className="mx-2 text-subtle">/</span>
            <span className="text-ink">Корзина</span>
          </nav>

          <h1 className="font-display text-3xl md:text-4xl font-bold text-ink tracking-tight mb-8">Корзина</h1>

          {items.length === 0 ? (
            <div className="bg-surface border border-line rounded-2xl p-12 text-center">
              <p className="text-muted text-[15px] mb-6">В корзине пока пусто</p>
              <Link to="/products"><Button variant="primary" arrow>Перейти в каталог</Button></Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
              {/* Items */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="bg-surface border border-line rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-surface-soft overflow-hidden shrink-0">
                      {product.imageUrls[0] && (
                        <img src={product.imageUrls[0]} alt={product.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/products/${product.slug}`} className="no-underline">
                        <p className="text-ink text-[15px] font-medium leading-snug line-clamp-2 hover:text-accent transition-colors">{product.name}</p>
                      </Link>
                      <p className="text-muted text-[13px] mt-1 tabular-nums">{(product.price ?? 0).toLocaleString('ru-RU')} ₽</p>
                    </div>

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
                        {((product.price ?? 0) * quantity).toLocaleString('ru-RU')} ₽
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="text-[12px] text-subtle hover:text-red-600 transition-colors mt-1"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <aside className="bg-surface border border-line rounded-2xl p-6 lg:sticky lg:top-28">
                <h2 className="font-display text-lg font-semibold text-ink mb-5">Ваш заказ</h2>
                <div className="flex items-baseline justify-between mb-6">
                  <span className="text-[13px] uppercase tracking-[0.12em] text-muted">Итого</span>
                  <span className="font-display text-2xl font-bold text-primary tabular-nums">
                    {totalPrice.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
                <Button variant="primary" size="lg" arrow className="w-full" onClick={() => navigate('/checkout')}>
                  Оформить заказ
                </Button>
                <Link to="/products" className="block text-center text-[13px] text-muted hover:text-accent mt-4 no-underline">
                  Продолжить покупки
                </Link>
              </aside>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
