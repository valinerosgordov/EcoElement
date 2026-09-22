import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, ApiError } from '../services/api';
import type { OrderPaymentStatus } from '../types';

type Phase = 'checking' | 'succeeded' | 'pending' | 'canceled' | 'failed' | 'unavailable';

// The webhook may lag behind the browser redirect (or be unreachable on plain HTTP),
// so the return page polls the backend, which re-checks the payment with YooKassa.
const MAX_ATTEMPTS = 6;
const RETRY_DELAY_MS = 3000;

export function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const stateOrderId = (location.state as { orderId?: number } | null)?.orderId;
  const orderId = Number(searchParams.get('orderId')) || stateOrderId || 0;

  return <OrderPaymentResult key={orderId} orderId={orderId} />;
}

function OrderPaymentResult({ orderId }: { orderId: number }) {
  const [status, setStatus] = useState<OrderPaymentStatus | null>(null);
  const [phase, setPhase] = useState<Phase>(orderId ? 'checking' : 'failed');
  const [round, setRound] = useState(0);
  const [payError, setPayError] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;

    const tick = async () => {
      attempts += 1;
      try {
        const current = await api.payments.getStatus(orderId);
        if (cancelled) return;
        setStatus(current);

        if (current.paymentStatus === 'succeeded') {
          setPhase('succeeded');
          return;
        }
        if (current.paymentStatus === 'canceled') {
          setPhase('canceled');
          return;
        }
        if (current.paymentStatus === 'none') {
          setPhase('canceled');
          return;
        }
        if (attempts >= MAX_ATTEMPTS) {
          setPhase('pending');
          return;
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && [401, 403, 404].includes(err.status)) {
          setPhase('unavailable');
          return;
        }
        if (attempts >= MAX_ATTEMPTS) {
          setPhase('failed');
          return;
        }
      }

      if (!cancelled) timer = setTimeout(tick, RETRY_DELAY_MS);
    };

    timer = setTimeout(tick, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId, round]);

  const checkAgain = () => {
    setPhase('checking');
    setRound(current => current + 1);
  };

  // initiate() reuses an open payment's redirect URL and creates a fresh one when the
  // previous was canceled — a single retry path for both cases.
  const startPayment = async () => {
    setPayError('');
    setStarting(true);
    try {
      const initiation = await api.payments.initiate(orderId);
      window.location.assign(initiation.confirmationUrl);
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : 'Не удалось перейти к оплате. Попробуйте ещё раз.');
      setStarting(false);
    }
  };

  return (
    <main className="min-h-screen pt-8 pb-16 bg-surface-soft flex items-center">
      <div className="max-w-xl mx-auto px-6 w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-m p-10 text-center"
        >
          {phase === 'checking' && (
            <>
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">
                Проверяем статус оплаты…
              </h1>
              <p className="t-body text-muted mb-6">
                Обычно это занимает несколько секунд. Обновлять страницу не нужно.
              </p>
            </>
          )}

          {phase === 'succeeded' && (
            <>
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
                Заказ оплачен!
              </h1>
              <p className="t-body text-muted mb-6">
                Спасибо! Оплата прошла успешно, мы уже собираем заказ к отправке.
              </p>
            </>
          )}

          {phase === 'pending' && (
            <>
              <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">
                Платёж ещё обрабатывается
              </h1>
              <p className="t-body text-muted mb-6">
                Платёж пока не подтверждён. Если вы ещё не оплатили заказ, перейдите к оплате.
                Если деньги списаны — проверьте статус ещё раз через несколько минут или свяжитесь с нами.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
                <button type="button" onClick={checkAgain} className="btn-m btn-m-outline">
                  Проверить ещё раз
                </button>
                {status?.paymentStatus !== 'waiting_for_capture' && (
                  <button type="button" onClick={startPayment} disabled={starting} className="btn-m btn-m-primary disabled:opacity-60">
                    {starting ? 'Переход…' : 'Перейти к оплате'}
                  </button>
                )}
              </div>
            </>
          )}

          {phase === 'canceled' && (
            <>
              <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">
                Оплата не была завершена
              </h1>
              <p className="t-body text-muted mb-6">
                Заказ {orderId ? `№${orderId} ` : ''}сохранён. Можно попробовать снова — или оплатить
                после подтверждения: менеджер свяжется с вами.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
                <button type="button" onClick={startPayment} disabled={starting} className="btn-m btn-m-primary disabled:opacity-60">
                  {starting ? 'Переход…' : 'Попробовать снова'}
                </button>
                <Link to="/contacts" className="btn-m btn-m-outline no-underline">
                  Связаться с нами
                </Link>
              </div>
            </>
          )}

          {phase === 'unavailable' && (
            <>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">Заказ недоступен</h1>
              <p className="t-body text-muted mb-6">
                Откройте исходную вкладку оформления заказа или войдите в свой аккаунт.
                Если это не помогает, свяжитесь с магазином и сообщите номер заказа.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
                <Link to="/login" className="btn-m btn-m-primary no-underline">Войти</Link>
                <Link to="/contacts" className="btn-m btn-m-outline no-underline">Связаться с нами</Link>
              </div>
            </>
          )}

          {phase === 'failed' && (
            <>
              <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5 19h14a2 2 0 001.84-2.75L13.74 4a2 2 0 00-3.5 0L3.2 16.25A2 2 0 005 19z" />
                </svg>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">
                Не удалось получить статус оплаты
              </h1>
              <p className="t-body text-muted mb-6">
                {orderId
                  ? 'Проверьте подключение к интернету и попробуйте ещё раз. Если деньги были списаны — свяжитесь с нами, мы проверим оплату.'
                  : 'Ссылка не содержит номер заказа — вернитесь в личный кабинет или свяжитесь с нами.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
                {orderId && (
                  <button type="button" onClick={checkAgain} className="btn-m btn-m-primary">
                    Попробовать ещё раз
                  </button>
                )}
                <Link to="/contacts" className="btn-m btn-m-outline no-underline">
                  Связаться с нами
                </Link>
              </div>
            </>
          )}

          {payError && (
            <div className="bg-red-50 text-danger text-[13px] px-4 py-3 rounded-[12px] mb-6">{payError}</div>
          )}

          {orderId > 0 && status && (
            <div className="bg-surface-tint rounded-xl p-4 mb-6">
              <p className="t-body-sm text-subtle mb-1">Номер заказа</p>
              <p className="font-display text-[28px] font-semibold text-ink tabular-nums">#{orderId}</p>
              <p className="t-body-sm text-muted mt-2">
                Сумма: <span className="font-semibold text-ink tabular-nums">{status.amount.toLocaleString('ru-RU')} ₽</span>
              </p>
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
