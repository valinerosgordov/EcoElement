import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';

export function OrderSuccessPage() {
  const location = useLocation();
  const state = location.state as { orderId?: number; total?: number } | null;
  const orderId = state?.orderId;
  const total = state?.total;

  return (
    <main className="min-h-screen pt-28 pb-16 bg-cream/30 flex items-center">
      <div className="max-w-xl mx-auto px-6 w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-sage/30 p-10 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6"
          >
            <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </motion.div>

          <h1 className="font-heading text-2xl md:text-3xl font-bold text-charcoal mb-3">
            Спасибо за заказ!
          </h1>
          <p className="text-warm-gray text-sm leading-relaxed mb-6">
            Мы получили вашу заявку и свяжемся с вами в ближайшее время для подтверждения.
          </p>

          {orderId && (
            <div className="bg-cream/50 rounded-xl p-4 mb-6">
              <p className="text-xs text-warm-gray uppercase tracking-wider mb-1">Номер заказа</p>
              <p className="text-2xl font-bold text-primary">#{orderId}</p>
              {total !== undefined && (
                <p className="text-sm text-warm-gray mt-2">
                  Сумма: <span className="font-semibold text-charcoal">{total.toLocaleString('ru-RU')} ₽</span>
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/products">
              <Button variant="outline">Продолжить покупки</Button>
            </Link>
            <Link to="/">
              <Button>На главную</Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
