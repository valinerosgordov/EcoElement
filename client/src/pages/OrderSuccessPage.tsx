import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

export function OrderSuccessPage() {
  const location = useLocation();
  const state = location.state as { orderId?: number; total?: number } | null;
  const orderId = state?.orderId;
  const total = state?.total;

  return (
    <main className="min-h-screen pt-8 pb-16 bg-surface-soft flex items-center">
      <div className="max-w-xl mx-auto px-6 w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-m p-10 text-center"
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

          <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">
            Спасибо за заказ!
          </h1>
          <p className="t-body text-muted mb-6">
            Мы получили вашу заявку и свяжемся с вами в ближайшее время для подтверждения.
          </p>

          {orderId && (
            <div className="bg-surface-tint rounded-xl p-4 mb-6">
              <p className="t-body-sm text-subtle mb-1">Номер заказа</p>
              <p className="font-display text-[28px] font-semibold text-ink tabular-nums">#{orderId}</p>
              {total !== undefined && (
                <p className="t-body-sm text-muted mt-2">
                  Сумма: <span className="font-semibold text-ink tabular-nums">{total.toLocaleString('ru-RU')} ₽</span>
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/products" className="btn-m btn-m-outline no-underline">
              Продолжить покупки
            </Link>
            <Link to="/" className="btn-m btn-m-primary no-underline">
              На главную
            </Link>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
