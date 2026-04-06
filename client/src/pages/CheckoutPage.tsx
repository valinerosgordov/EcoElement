import { useState, useRef } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { api } from '../services/api';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const { items, totalPrice, clearCart } = useCartStore();
  const [form, setForm] = useState({
    name: user?.firstName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    shippingAddress: '',
    comment: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const orderCompleted = useRef(false);

  if (items.length === 0 && !orderCompleted.current) return <Navigate to="/products" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const orderItems = items.map((i) => ({ productId: i.product.id, quantity: i.quantity }));

      if (isAuthenticated) {
        await api.orders.create({
          shippingAddress: form.shippingAddress,
          phone: form.phone,
          comment: form.comment || undefined,
          items: orderItems,
        });
      } else {
        await api.orders.createGuest({
          name: form.name,
          phone: form.phone,
          email: form.email || undefined,
          shippingAddress: form.shippingAddress,
          comment: form.comment || undefined,
          items: orderItems,
        });
      }

      orderCompleted.current = true;
      clearCart();
      navigate(isAuthenticated ? '/cabinet' : '/', { replace: true });
    } catch {
      setError('Ошибка при оформлении заказа. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full px-4 py-2.5 rounded-md border border-border bg-white text-charcoal text-[14px] focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors";

  return (
    <main className="min-h-screen pt-28 pb-16 bg-light-gray">
      <div className="max-w-4xl mx-auto px-6">
        <h1 className="text-2xl font-bold text-charcoal mb-6">Оформление заказа</h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3">
            <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-border p-6 space-y-4">
              {error && (
                <div className="bg-red-50 text-danger text-[13px] px-4 py-3 rounded-md">{error}</div>
              )}

              {!isAuthenticated && (
                <p className="text-[13px] text-warm-gray mb-2">
                  Есть аккаунт? <Link to="/login" className="text-primary font-medium">Войти</Link>
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Имя *</label>
                  <input type="text" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputClass} placeholder="Ваше имя" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Телефон *</label>
                  <input type="tel" required value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={inputClass} placeholder="+7 (999) 123-45-67" />
                </div>
              </div>

              {!isAuthenticated && (
                <div>
                  <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Email</label>
                  <input type="email" value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass} placeholder="your@email.com" />
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Адрес доставки *</label>
                <textarea required rows={2} value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  className={`${inputClass} resize-none`} placeholder="Город, улица, дом, квартира" />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Комментарий</label>
                <textarea rows={2} value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  className={`${inputClass} resize-none`} placeholder="Пожелания к заказу" />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Оформление...' : `Оформить заказ — ${totalPrice.toLocaleString('ru-RU')} ₽`}
              </Button>
            </form>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-border p-5 sticky top-28">
              <h2 className="text-[13px] font-bold text-charcoal mb-3">Ваш заказ</h2>
              <div className="space-y-2 mb-3">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-[13px]">
                    <span className="text-warm-gray">
                      {item.product.name} <span className="text-warm-gray/60">x{item.quantity}</span>
                    </span>
                    <span className="text-charcoal font-medium">
                      {((item.product.price ?? 0) * item.quantity).toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-3 flex justify-between">
                <span className="font-medium text-charcoal text-[14px]">Итого</span>
                <span className="text-lg font-bold text-primary">
                  {totalPrice.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
