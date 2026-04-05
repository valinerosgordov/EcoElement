import { useState, useRef } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { api } from '../services/api';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { items, totalPrice, clearCart } = useCartStore();
  const [form, setForm] = useState({ shippingAddress: '', phone: '', comment: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const orderCompleted = useRef(false);

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (items.length === 0 && !orderCompleted.current) return <Navigate to="/products" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.orders.create({
        shippingAddress: form.shippingAddress,
        phone: form.phone,
        comment: form.comment || undefined,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      orderCompleted.current = true;
      clearCart();
      navigate('/cabinet', { replace: true });
    } catch {
      setError('Ошибка при оформлении заказа');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen pt-28 pb-16 bg-cream/30">
      <div className="max-w-4xl mx-auto px-6">
        <h1 className="font-heading text-2xl font-bold text-charcoal mb-8">Оформление заказа</h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Form */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="lg:col-span-3">
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-sage/30 p-8 space-y-5">
              {error && (
                <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>
              )}

              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">
                  Адрес доставки *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors resize-none"
                  placeholder="Город, улица, дом, квартира"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">Телефон *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors"
                  placeholder="+7 (999) 123-45-67"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">Комментарий</label>
                <textarea
                  rows={2}
                  value={form.comment}
                  onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors resize-none"
                  placeholder="Пожелания к заказу"
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Оформление...' : `Оформить заказ — ${totalPrice.toLocaleString('ru-RU')} ₽`}
              </Button>
            </form>
          </motion.div>

          {/* Order summary */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-sage/30 p-6 sticky top-28">
              <h2 className="font-heading text-sm font-bold text-charcoal uppercase tracking-wider mb-4">Ваш заказ</h2>
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-warm-gray">
                      {item.product.name} <span className="text-warm-gray/50">x{item.quantity}</span>
                    </span>
                    <span className="text-charcoal font-medium">
                      {((item.product.price ?? 0) * item.quantity).toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-sage/20 pt-4 flex justify-between">
                <span className="font-medium text-charcoal">Итого</span>
                <span className="font-heading text-lg font-bold text-forest">
                  {totalPrice.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <Link to="/products" className="block text-center text-xs text-forest mt-4 hover:underline">
                Продолжить покупки
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
