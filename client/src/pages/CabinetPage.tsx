import { OrderDeliveryDetails } from '../components/OrderDeliveryDetails';
import { useState, useEffect } from 'react';
import { formatOrderDate } from '../checkout/orderDateTime';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import { api, ApiError } from '../services/api';
import type { Order } from '../types';
import { SealBadge } from '../components/ui/SealBadge';

const statusLabels: Record<string, string> = {
  Pending: 'Ожидает',
  Confirmed: 'Подтверждён',
  Processing: 'В обработке',
  Shipped: 'Отправлен',
  Delivered: 'Доставлен',
  Cancelled: 'Отменён',
};

const statusColors: Record<string, string> = {
  Pending:    'bg-amber-50 text-amber-700 border border-amber-200',
  Confirmed:  'bg-blue-50 text-blue-700 border border-blue-200',
  Processing: 'bg-purple-50 text-purple-700 border border-purple-200',
  Shipped:    'bg-cyan-50 text-cyan-700 border border-cyan-200',
  Delivered:  'bg-mint-deep/10 text-mint-deep border border-mint-deep/30',
  Cancelled:  'bg-red-50 text-danger border border-red-200',
};

const bonusTypeLabels: Record<string, string> = {
  Earned: 'Начисление',
  Spent: 'Списание',
  Refunded: 'Возврат',
  Welcome: 'Приветственный бонус',
};

interface BonusData {
  balance: number;
  transactions: Array<{ id: number; amount: number; type: string; orderId?: number; description?: string; createdAt: string }>;
}

interface ProfileForm {
  firstName: string;
  lastName: string;
  phone: string;
}

export function CabinetPage() {
  const { user, isAuthenticated, isLoading, logout, updateProfile } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [bonuses, setBonuses] = useState<BonusData | null>(null);
  const [tab, setTab] = useState<'orders' | 'bonuses' | 'profile'>('profile');
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      api.orders.getAll().then(setOrders).catch(() => {});
      api.bonuses.getBalance().then(setBonuses).catch(() => {});
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface-soft pt-8 pb-16 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted mb-8">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2">/</span>
            <span className="text-subtle">Личный кабинет</span>
          </nav>
          {/* Каркас повторяет раскладку макета: слева приветствие с формой, справа фото */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 lg:gap-12 items-start animate-pulse" aria-hidden="true">
            <div className="space-y-6">
              <div className="h-14 w-3/4 rounded-lg bg-surface-tint" />
              <div className="h-4 w-44 rounded bg-surface-tint" />
              <div className="flex flex-wrap gap-3">
                <div className="h-11 w-28 rounded-xl bg-surface-tint" />
                <div className="h-11 w-32 rounded-xl bg-surface-tint" />
                <div className="h-11 w-28 rounded-xl bg-surface-tint" />
              </div>
              <div className="space-y-4 pt-2">
                <div className="h-12 rounded-xl bg-surface-tint" />
                <div className="h-12 rounded-xl bg-surface-tint" />
                <div className="h-12 rounded-xl bg-surface-tint" />
                <div className="h-12 rounded-xl bg-surface-tint" />
              </div>
            </div>
            <div className="hidden lg:block aspect-[888/633] rounded-[24px] bg-surface-tint" />
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const profileValues = profileForm ?? {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ?? '',
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateProfile(profileValues);
      setProfileForm(null);
      setSaveMsg({ ok: true, text: 'Данные сохранены' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof ApiError ? err.message : 'Не удалось сохранить. Попробуйте позже.' });
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "field-m";
  const labelCls = "block t-body-sm text-subtle mb-2";

  return (
    <main className="min-h-screen bg-surface-soft pt-8 pb-16 lg:pt-12">
      <div className="shell">
        <nav className="t-body text-muted mb-8">
          <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
          <span className="mx-2">/</span>
          <span className="text-subtle">Личный кабинет</span>
        </nav>

        {/* Раскладка макета: слева приветствие с формой, справа фотография с печатью */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          <div className="min-w-0">
            <h1 className="m-0" style={{ fontSize: 'clamp(40px, 3.75vw, 72px)' }}>
              Привет, {user?.firstName}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button
                type="button"
                onClick={() => { logout(); window.location.href = '/login'; }}
                className="t-body text-accent transition-colors hover:text-accent-deep"
              >
                Выйти из профиля
              </button>
              {user?.role === 'Admin' && (
                <Link to="/admin" className="t-body text-primary no-underline hover:text-primary-dark">
                  Админ-панель
                </Link>
              )}
            </div>

            {/* Tabs */}
            <div className="mt-10 mb-8 flex flex-wrap gap-2">
              {(['profile', 'orders', 'bonuses'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`btn-m btn-m-sm ${
                    tab === t ? 'btn-m-primary' : 'bg-white text-muted border border-line hover:text-primary'
                  }`}
                >
                  {t === 'orders' ? 'Мои заказы' : t === 'bonuses' ? 'Бонусы' : 'Профиль'}
                </button>
              ))}
            </div>

            {/* Orders tab */}
            {tab === 'orders' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                {orders.length === 0 ? (
                  <div className="card-m p-12 text-center">
                    <p className="t-body text-muted mb-6">У вас пока нет заказов</p>
                    <Link to="/products" className="btn-m btn-m-outline no-underline">Перейти в каталог</Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => (
                      <div key={order.id} className="card-m p-6 transition-colors hover:border-line-strong">
                        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                          <div className="flex items-center gap-3">
                            <span className="font-display text-[15px] font-medium text-ink tabular-nums">Заказ #{order.id}</span>
                            <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${statusColors[order.status] || 'bg-bg text-muted border border-line-strong'}`}>
                              {statusLabels[order.status] || order.status}
                            </span>
                          </div>
                          <span className="text-[12px] text-muted tabular-nums">
                            {formatOrderDate(order.createdAt)}
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {order.items.map((item, i) => (
                            <div key={i} className="flex items-center justify-between text-[13px] gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                {item.productImage && (
                                  <img src={item.productImage} alt="" className="w-10 h-10 rounded-md object-cover shrink-0" />
                                )}
                                <span className="text-ink truncate">{item.productName}</span>
                                <span className="text-muted tabular-nums shrink-0">×{item.quantity}</span>
                              </div>
                              <span className="font-medium text-ink tabular-nums shrink-0">
                                {(item.unitPrice * item.quantity).toLocaleString('ru-RU')} ₽
                              </span>
                            </div>
                          ))}
                        </div>

                        {order.status === 'Pending' && (
                          <Link to={`/payment/result?orderId=${order.id}`} className="btn-primary inline-flex mt-4">
                            Продолжить оплату
                          </Link>
                        )}
                        <OrderDeliveryDetails delivery={order.delivery} />
                        <div className="mt-5 pt-4 border-t border-line flex justify-between items-baseline">
                          <span className="text-[12px] uppercase tracking-[0.14em] text-muted">Итого</span>
                          <span className="font-display text-lg font-semibold text-ink tabular-nums">
                            {order.totalAmount.toLocaleString('ru-RU')} ₽
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Bonuses tab */}
            {tab === 'bonuses' && bonuses && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-3">
                <div className="card-m p-6 md:p-8">
                  <h3 className="font-display text-lg font-semibold text-ink m-0">Бонусный баланс</h3>
                  <div className="mt-3 font-display text-[40px] font-semibold leading-none text-ink tabular-nums md:text-[56px]">
                    {bonuses.balance.toLocaleString('ru-RU')} ₽
                  </div>
                  <p className="t-body text-muted mt-3 m-0">Можно оплатить до 30% от стоимости заказа.</p>
                </div>

                <div className="card-m p-6 md:p-8">
                  <h3 className="font-display text-lg font-semibold text-ink mb-5">История операций</h3>
                  {bonuses.transactions.length === 0 ? (
                    <p className="text-muted text-[14px] py-8 text-center">Операций пока нет</p>
                  ) : (
                    <div className="space-y-1">
                      {bonuses.transactions.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between py-3 border-b border-line last:border-0 gap-3">
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-ink">{bonusTypeLabels[tx.type] || tx.type}</p>
                            <p className="text-[12px] text-muted mt-0.5 tabular-nums">
                              {tx.description || (tx.orderId ? `Заказ #${tx.orderId}` : '')}
                              {tx.description || tx.orderId ? ' · ' : ''}
                              {new Date(tx.createdAt).toLocaleDateString('ru-RU')}
                            </p>
                          </div>
                          <span className={`font-display font-semibold tabular-nums shrink-0 ${tx.amount > 0 ? 'text-mint-deep' : 'text-danger'}`}>
                            {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString('ru-RU')} ₽
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Profile tab */}
            {tab === 'profile' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                <form onSubmit={handleProfileSave} className="space-y-4">
                  <div>
                    <label className={labelCls}>Имя</label>
                    <input
                      type="text" required
                      value={profileValues.firstName}
                      onChange={(e) => setProfileForm({ ...profileValues, firstName: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Фамилия</label>
                    <input
                      type="text"
                      value={profileValues.lastName}
                      onChange={(e) => setProfileForm({ ...profileValues, lastName: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Телефон</label>
                    <input
                      type="tel"
                      value={profileValues.phone}
                      onChange={(e) => setProfileForm({ ...profileValues, phone: e.target.value })}
                      className={`${inputCls} tabular-nums`}
                      placeholder="+7 (999) 123-45-67"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Email</label>
                    <input type="email" value={user?.email ?? ''} disabled className={`${inputCls} opacity-60 cursor-not-allowed`} />
                  </div>
                  {saveMsg && (
                    <p className={`text-[13px] ${saveMsg.ok ? 'text-mint-deep' : 'text-red-600'}`}>{saveMsg.text}</p>
                  )}
                  <div className="pt-2">
                    <button type="submit" className="btn-m btn-m-red w-full disabled:opacity-60" disabled={saving}>
                      {saving ? 'Сохранение…' : 'Сохранить'}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </div>

          {/* Фотография с печатью — правая колонка макета */}
          <div className="relative hidden lg:block rounded-[24px] overflow-hidden aspect-[888/633]">
            <img src="/images/hero-1-crab.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
            <SealBadge className="right-5 top-5 h-[104px] w-[104px]" />
          </div>
        </div>
      </div>
    </main>
  );
}
