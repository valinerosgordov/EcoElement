import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../services/api';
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
  Pending: 'bg-amber-100 text-amber-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  Processing: 'bg-purple-100 text-purple-700',
  Shipped: 'bg-cyan-100 text-cyan-700',
  Delivered: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700',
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

export function CabinetPage() {
  const { user, isAuthenticated, isLoading, logout, updateProfile } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [bonuses, setBonuses] = useState<BonusData | null>(null);
  const [tab, setTab] = useState<'orders' | 'bonuses' | 'profile'>('orders');
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      api.orders.getAll().then(setOrders).catch(() => {});
      api.bonuses.getBalance().then(setBonuses).catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        firstName: user.firstName,
        lastName: user.lastName ?? '',
        phone: user.phone ?? '',
      });
    }
  }, [user]);

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(profileForm);
    } catch { /* */ }
    setSaving(false);
  };

  return (
    <main className="min-h-screen pt-28 pb-16 bg-cream/30">
      <div className="max-w-4xl mx-auto px-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-2xl font-bold text-charcoal">Привет, {user?.firstName}!</h1>
            <p className="text-warm-gray text-sm mt-1">{user?.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {user?.role === 'Admin' && (
              <Link to="/admin"><Button variant="outline" size="sm">Админ-панель</Button></Link>
            )}
            <Button variant="ghost" size="sm" onClick={() => { logout(); window.location.href = '/login'; }}>Выйти</Button>
          </div>
        </div>

        {/* Bonus banner */}
        {bonuses && (
          <div className="bg-gradient-to-r from-primary to-primary-dark text-white rounded-2xl p-6 mb-8 flex items-center justify-between">
            <div>
              <p className="text-white/70 text-xs uppercase tracking-wider mb-1">Ваш бонусный баланс</p>
              <p className="text-3xl font-bold">{bonuses.balance.toLocaleString('ru-RU')} ₽</p>
              <p className="text-white/60 text-sm mt-1">Можно оплатить до 30% заказа</p>
            </div>
            <button
              onClick={() => setTab('bonuses')}
              className="bg-white/15 hover:bg-white/25 text-white text-sm px-4 py-2 rounded-full transition-colors"
            >
              История →
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-white rounded-xl p-1 border border-sage/30 w-fit">
          {(['orders', 'bonuses', 'profile'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t ? 'bg-forest text-white' : 'text-warm-gray hover:text-charcoal'
              }`}
            >
              {t === 'orders' ? 'Мои заказы' : t === 'bonuses' ? 'Бонусы' : 'Профиль'}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sage/30 p-12 text-center">
                <p className="text-warm-gray mb-4">У вас пока нет заказов</p>
                <Link to="/products"><Button variant="outline">Перейти в каталог</Button></Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="bg-white rounded-2xl border border-sage/30 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-charcoal">Заказ #{order.id}</span>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </div>
                      <span className="text-sm text-warm-gray">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</span>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-3">
                            {item.productImage && <img src={item.productImage} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                            <span className="text-charcoal">{item.productName}</span>
                            <span className="text-warm-gray">x{item.quantity}</span>
                          </div>
                          <span className="font-medium text-charcoal">{(item.unitPrice * item.quantity).toLocaleString('ru-RU')} ₽</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 pt-4 border-t border-sage/20 flex justify-between">
                      <span className="text-sm text-warm-gray">Итого</span>
                      <span className="font-heading font-bold text-charcoal">{order.totalAmount.toLocaleString('ru-RU')} ₽</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {tab === 'bonuses' && bonuses && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="bg-white rounded-2xl border border-sage/30 p-6">
              <h3 className="text-lg font-bold text-charcoal mb-4">История операций</h3>
              {bonuses.transactions.length === 0 ? (
                <p className="text-warm-gray text-sm py-8 text-center">Операций пока нет</p>
              ) : (
                <div className="space-y-3">
                  {bonuses.transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between py-3 border-b border-sage/10 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-charcoal">{bonusTypeLabels[tx.type] || tx.type}</p>
                        <p className="text-xs text-warm-gray">
                          {tx.description || (tx.orderId ? `Заказ #${tx.orderId}` : '')} · {new Date(tx.createdAt).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                      <span className={`font-bold ${tx.amount > 0 ? 'text-success' : 'text-danger'}`}>
                        {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {tab === 'profile' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <form onSubmit={handleProfileSave} className="bg-white rounded-2xl border border-sage/30 p-8 max-w-lg space-y-5">
              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">Имя</label>
                <input type="text" required value={profileForm.firstName} onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">Фамилия</label>
                <input type="text" value={profileForm.lastName} onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal uppercase tracking-wider mb-2">Телефон</label>
                <input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-sage/40 bg-offwhite text-charcoal text-sm focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest/20 transition-colors" />
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Сохранение...' : 'Сохранить'}</Button>
            </form>
          </motion.div>
        )}
      </div>
    </main>
  );
}
