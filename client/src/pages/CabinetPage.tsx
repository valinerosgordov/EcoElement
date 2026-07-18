import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { api, ApiError } from '../services/api';
import type { Order } from '../types';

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
  const [tab, setTab] = useState<'orders' | 'bonuses' | 'profile'>('orders');
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      api.orders.getAll().then(setOrders).catch(() => {});
      api.bonuses.getBalance().then(setBonuses).catch(() => {});
    }
  }, [isAuthenticated]);

  if (isLoading) return null;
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

  const inputCls = "w-full px-4 py-3 rounded-md border border-line-strong bg-surface text-ink text-[14px] placeholder:text-subtle focus:border-mint-deep focus:ring-2 focus:ring-mint-deep/20 outline-none transition-all";
  const labelCls = "block text-[11px] font-medium uppercase tracking-[0.14em] text-ink mb-2";

  return (
    <main className="min-h-screen pt-28 pb-16 bg-bg">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex items-start justify-between mb-10 gap-4">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink mb-3 transition-colors">
              <span aria-hidden="true">←</span> На главную
            </Link>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink tracking-tight">
              Привет, {user?.firstName}
            </h1>
            <p className="text-muted text-[13px] mt-1.5">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user?.role === 'Admin' && (
              <Link to="/admin"><Button variant="outline" size="sm">Админ-панель</Button></Link>
            )}
            <Button variant="ghost" size="sm" onClick={() => { logout(); window.location.href = '/login'; }}>
              Выйти
            </Button>
          </div>
        </div>

        {/* Bonus banner · просторная light-карточка с большой цифрой */}
        {bonuses && (
          <div className="relative bg-surface border border-line rounded-2xl p-8 md:p-10 mb-10 overflow-hidden">
            {/* Decorative hairline rings · subtle background */}
            <svg
              viewBox="0 0 200 200"
              className="absolute -right-12 -top-12 w-64 h-64 text-mint-deep pointer-events-none"
              aria-hidden="true"
            >
              <g fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.18">
                <circle cx="100" cy="100" r="80" />
                <circle cx="100" cy="100" r="60" />
                <circle cx="100" cy="100" r="40" />
              </g>
            </svg>

            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="md:col-span-2">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
                    Бонусный баланс
                  </span>
                  <span className="h-px w-10 bg-line-strong" />
                </div>

                <div className="flex items-baseline gap-2 mb-3">
                  <span className="font-display text-[clamp(3rem,7vw,5rem)] font-semibold text-ink tabular-nums leading-none">
                    {bonuses.balance.toLocaleString('ru-RU')}
                  </span>
                  <span className="font-display text-3xl md:text-4xl font-medium text-mint-deep">
                    ₽
                  </span>
                </div>

                <p className="text-muted text-[14px] leading-relaxed max-w-md">
                  Можно оплатить до 30% от стоимости заказа.
                </p>
              </div>

              <div className="md:justify-self-end">
                <Button variant="outline" arrow onClick={() => setTab('bonuses')}>
                  История
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tabs · outline pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {(['orders', 'bonuses', 'profile'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.12em] rounded-full transition-all duration-200 border ${
                tab === t
                  ? 'bg-ink text-white border-ink'
                  : 'bg-transparent text-muted border-line-strong hover:text-ink hover:border-ink'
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
              <div className="bg-surface border border-line rounded-2xl p-12 text-center">
                <p className="text-muted text-[14px] mb-5">У вас пока нет заказов</p>
                <Link to="/products"><Button variant="outline" arrow>Перейти в каталог</Button></Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div key={order.id} className="bg-surface border border-line rounded-2xl p-6 transition-colors hover:border-line-strong">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-display text-[15px] font-medium text-ink tabular-nums">Заказ #{order.id}</span>
                        <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${statusColors[order.status] || 'bg-bg text-muted border border-line-strong'}`}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </div>
                      <span className="text-[12px] text-muted tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString('ru-RU')}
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            <div className="bg-surface border border-line rounded-2xl p-6 md:p-8">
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
            <form onSubmit={handleProfileSave} className="bg-surface border border-line rounded-2xl p-6 md:p-8 max-w-lg space-y-4">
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
                <Button type="submit" variant="primary" arrow disabled={saving}>
                  {saving ? 'Сохранение…' : 'Сохранить'}
                </Button>
              </div>
            </form>
          </motion.div>
        )}
      </div>
    </main>
  );
}
