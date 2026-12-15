import { EmailSettingsPanel } from './admin/EmailSettingsPanel';
import { AutoResizeTextarea } from '../components/AutoResizeTextarea';
import { OrderDeliveryDetails } from '../components/OrderDeliveryDetails';
import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/useAuthStore';
import { useTextsStore } from '../store/useTextsStore';
import { api, ApiError } from '../services/api';
import { AdminBlogPanel, ImageUploadField } from './admin/AdminBlogPanel';
import { AudienceLinksPanel } from './admin/AudienceLinksPanel';
import { ContentTab } from './admin/ContentTab';
import { AdminDoctorsPanel } from './admin/AdminDoctorsPanel';
import { ReviewGroupEditor } from './admin/ReviewGroupEditor';
import { CheckoutOptionsPanel } from './admin/CheckoutOptionsPanel';
import { changeOrderStatus } from './admin/orderStatus';
import { formatOrderDate, formatOrderDateTime } from '../checkout/orderDateTime';
import type { Dashboard, AdminOrder, Product, Review, User } from '../types';
import { ProductCategory } from '../types';
import { productDetailSections } from '../content/productDetails';

type Tab = 'dashboard' | 'orders' | 'products' | 'blog' | 'doctors' | 'reviews' | 'users' | 'promos' | 'content';

interface SiteText { key: string; value: string; description?: string }
type TabLoadResult = { requestKey: string; status: 'ready' } | { requestKey: string; status: 'error'; message: string };

const statusLabels: Record<string, string> = {
  Pending: 'Ожидает', Confirmed: 'Подтверждён', Processing: 'В обработке',
  Shipped: 'Отправлен', Delivered: 'Доставлен', Cancelled: 'Отменён',
};
const statusColors: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-700', Confirmed: 'bg-blue-100 text-blue-700',
  Processing: 'bg-purple-100 text-purple-700', Shipped: 'bg-cyan-100 text-cyan-700',
  Delivered: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700',
};

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-sage/30 p-6">
      <p className="text-xs uppercase tracking-wider text-warm-gray mb-2">{label}</p>
      <p className={`text-2xl font-heading font-bold ${accent || 'text-charcoal'}`}>{value}</p>
    </div>
  );
}

function OrderDetailsModal({ order, onClose }: { order: AdminOrder; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Заказ №${order.id}`}>
      <div data-lenis-prevent className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 className="font-heading text-xl font-bold text-charcoal">Заказ №{order.id}</h2><p className="mt-1 text-xs text-warm-gray">{formatOrderDateTime(order.createdAt)}</p></div>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-warm-gray" aria-label="Закрыть">×</button>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <p><span className="text-warm-gray">Клиент:</span> {order.customerName}</p>
          <p><span className="text-warm-gray">Email:</span> {order.customerEmail || '—'}</p>
          <p><span className="text-warm-gray">Телефон:</span> {order.phone || '—'}</p>
          <p><span className="text-warm-gray">Источник:</span> {order.informationSource || '—'}</p>
          <p><span className="text-warm-gray">Статус:</span> {statusLabels[order.status] || order.status}</p>
          <p><span className="text-warm-gray">Оплата:</span> {order.paymentStatus || order.paymentMethod || '—'}</p>
          <p className="sm:col-span-2"><span className="text-warm-gray">Адрес:</span> {order.shippingAddress || '—'}</p>
          <p className="sm:col-span-2"><span className="text-warm-gray">Комментарий:</span> {order.comment || '—'}</p>
        </div>
        <OrderDeliveryDetails delivery={order.delivery} showError />
        <div className="my-5 border-t border-sage/20 pt-4">
          <h3 className="mb-2 font-medium text-charcoal">Состав заказа</h3>
          <div className="space-y-2 text-sm">{order.items.map((item) => <div key={`${item.productId}-${item.productName}`} className="flex justify-between gap-3"><span>{item.productName} × {item.quantity}</span><span>{(item.unitPrice * item.quantity).toLocaleString('ru-RU')} ₽</span></div>)}</div>
          {order.packagingCost > 0 && <p className="mt-2 flex justify-between text-sm"><span>Упаковка на весь заказ</span><span>{order.packagingCost.toLocaleString('ru-RU')} ₽</span></p>}
        </div>
        <div className="space-y-1 border-t border-sage/20 pt-4 text-sm">
          <p>Доставка: {order.deliveryCost.toLocaleString('ru-RU')} ₽</p>
          {order.discountAmount > 0 && <p>Скидка: −{order.discountAmount.toLocaleString('ru-RU')} ₽ {order.promoCode ? `(${order.promoCode})` : ''}</p>}
          {order.bonusUsed > 0 && <p>Списано бонусами: −{order.bonusUsed.toLocaleString('ru-RU')} ₽</p>}
          {order.bonusEarned > 0 && <p>Начислено бонусов: {order.bonusEarned.toLocaleString('ru-RU')} ₽</p>}
          <p className="pt-2 text-base font-semibold">Итого: {order.totalAmount.toLocaleString('ru-RU')} ₽</p>
        </div>
      </div>
    </div>
  );
}

export function AdminPage() {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <p role="status" className="text-center text-warm-gray">Проверяем вход…</p>
    </main>
  );
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: '/admin' }} replace />;
  if (user?.role !== 'Admin') return <Navigate to="/cabinet" replace />;

  // A new account must never see data loaded for the previous administrator.
  return <AdminWorkspace key={user.id} />;
}

function AdminWorkspace() {
  const updateText = useTextsStore((state) => state.updateText);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderStatusError, setOrderStatusError] = useState<string | null>(null);
  const [changingOrderStatus, setChangingOrderStatus] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [texts, setTexts] = useState<SiteText[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [orderFrom, setOrderFrom] = useState('');
  const [orderTo, setOrderTo] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [orderLimit, setOrderLimit] = useState(20);
  const [orderFilter, setOrderFilter] = useState<{ from?: string; to?: string; status?: string }>({});
  const [retryRevision, setRetryRevision] = useState(0);
  const [loadResult, setLoadResult] = useState<TabLoadResult | null>(null);
  const requestKey = `${tab}:${retryRevision}:${tab === 'orders' ? `${orderFilter.from ?? ''}:${orderFilter.to ?? ''}:${orderFilter.status ?? ''}` : ''}`;
  const activeResult = loadResult?.requestKey === requestKey ? loadResult : null;
  const selfLoading = tab === 'blog' || tab === 'doctors' || tab === 'promos';
  const isTabLoading = !selfLoading && activeResult === null;
  const tabError = !selfLoading && activeResult?.status === 'error' ? activeResult.message : null;

  useEffect(() => {
    let active = true;
    const load = <T,>(request: Promise<T>, onLoaded: (data: T) => void): void => {
      void request.then((data) => {
        if (!active) return;
        onLoaded(data);
        setLoadResult({ requestKey, status: 'ready' });
      }).catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ApiError && error.status === 403
          ? 'Нет доступа к этому разделу. Войдите в аккаунт администратора.'
          : error instanceof ApiError && error.status === 429
            ? 'Слишком много запросов. Подождите минуту и повторите загрузку.'
            : 'Не удалось загрузить данные. Проверьте соединение и попробуйте снова.';
        setLoadResult({ requestKey, status: 'error', message });
      });
    };

    if (tab === 'dashboard') load(api.admin.getDashboard(), setDashboard);
    if (tab === 'orders') load(api.admin.getOrders(orderFilter.status, orderFilter.from, orderFilter.to), setOrders);
    if (tab === 'products') load(api.admin.getProducts(), setProducts);
    if (tab === 'reviews') load(api.admin.getReviews(), setReviews);
    if (tab === 'users') load(api.admin.getUsers(), setUsers);
    if (tab === 'content') load(api.admin.getTexts(), setTexts);
    return () => { active = false; };
  }, [tab, requestKey, orderFilter.from, orderFilter.to]);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: 'Дашборд' },
    { key: 'orders', label: 'Заказы' },
    { key: 'products', label: 'Товары' },
    { key: 'blog', label: 'Блог' },
    { key: 'doctors', label: 'Для врачей' },
    { key: 'reviews', label: 'Отзывы' },
    { key: 'users', label: 'Пользователи' },
    { key: 'promos', label: 'Промокоды' },
    { key: 'content', label: 'Контент' },
  ];

  const handleStatusChange = async (orderId: number, status: number) => {
    setOrderStatusError(null);
    setChangingOrderStatus(true);
    const result = await changeOrderStatus(
      () => api.admin.updateOrderStatus(orderId, status),
      () => api.admin.getOrders(orderFilter.status, orderFilter.from, orderFilter.to),
    );
    if (result.orders !== null) setOrders(result.orders);
    setOrderStatusError(result.error);
    setChangingOrderStatus(false);
  };

  const applyOrderFilter = () => {
    setOrderLimit(20);
    setOrderFilter({ from: orderFrom || undefined, to: orderTo || undefined, status: orderStatus || undefined });
    setRetryRevision((revision) => revision + 1);
  };

  const exportOrders = async () => {
    try {
      const blob = await api.admin.exportOrders(orderFilter.from, orderFilter.to);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'orders.csv';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось скачать заказы');
    }
  };

  const moveProduct = async (index: number, direction: -1 | 1) => {
    const next = index + direction;
    if (index < 0 || next < 0 || next >= products.length) return;
    const copy = [...products];
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item);
    setProducts(copy);
    try {
      await api.admin.reorderProducts(copy.map((product) => product.id));
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Не удалось изменить порядок товаров');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Удалить продукт?')) return;
    try {
      await api.admin.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Ошибка при удалении');
    }
  };

  const handleSaveProduct = async () => {
    if (!editingProduct) return;
    try {
      if (editingProduct.id) {
        await api.admin.updateProduct(editingProduct.id, editingProduct);
      } else {
        await api.admin.createProduct(editingProduct);
      }
      setEditingProduct(null);
      api.admin.getProducts().then(setProducts);
    } catch (err) {
      alert(err instanceof ApiError ? `Не удалось сохранить товар: ${err.message}` : 'Не удалось сохранить товар');
    }
  };

  const handleApproveReview = async (id: number) => {
    try {
      await api.admin.approveReview(id);
      api.admin.getReviews().then(setReviews);
    } catch { alert('Ошибка при одобрении'); }
  };

  const handleDeleteReview = async (id: number) => {
    if (!confirm('Удалить отзыв?')) return;
    try {
      await api.admin.deleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch { alert('Ошибка при удалении'); }
  };

  return (
    <main className="min-h-screen pt-8 pb-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <h1 className="font-heading text-2xl font-bold text-charcoal mb-6">Админ-панель</h1>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-white rounded-xl p-1 border border-sage/30 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setRetryRevision((revision) => revision + 1);
              }}
              className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                tab === t.key ? 'bg-charcoal text-white' : 'text-warm-gray hover:text-charcoal'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isTabLoading && (
          <p role="status" className="rounded-2xl border border-sage/30 bg-white p-8 text-center text-warm-gray">Загружаем данные…</p>
        )}
        {tabError && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6">
            <p className="mb-4 text-sm text-red-700">{tabError}</p>
            <Button size="sm" onClick={() => setRetryRevision((revision) => revision + 1)}>Повторить загрузку</Button>
          </div>
        )}

        {!isTabLoading && !tabError && <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* Dashboard */}
          {tab === 'dashboard' && dashboard && (
            <div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                <StatCard label="Всего заказов" value={dashboard.totalOrders} />
                <StatCard label="Ожидают" value={dashboard.pendingOrders} accent="text-amber-600" />
                <StatCard label="Выручка" value={`${dashboard.totalRevenue.toLocaleString('ru-RU')} ₽`} accent="text-forest" />
                <StatCard label="Товаров" value={dashboard.totalProducts} />
                <StatCard label="Пользователей" value={dashboard.totalUsers} />
              </div>
              <h2 className="font-heading text-lg font-bold text-charcoal mb-4">Последние заказы</h2>
              <div className="bg-white rounded-2xl border border-sage/30 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-cream/60">
                    <tr>
                      <th className="text-left p-4 font-medium text-warm-gray">ID</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Клиент</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Сумма</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Статус</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Дата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentOrders.map((order) => (
                      <tr key={order.id} className="border-t border-sage/10">
                        <td className="p-4 text-charcoal">#{order.id}</td>
                        <td className="p-4">
                          <div className="text-charcoal">{order.customerName}</div>
                          <div className="text-xs text-warm-gray">{order.customerEmail}</div>
                        </td>
                        <td className="p-4 font-medium text-charcoal">{order.totalAmount.toLocaleString('ru-RU')} ₽</td>
                        <td className="p-4">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[order.status] || ''}`}>
                            {statusLabels[order.status] || order.status}
                          </span>
                        </td>
                        <td className="p-4 text-warm-gray">{formatOrderDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Orders */}
          {tab === 'orders' && (
            <div>
              {orderStatusError && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{orderStatusError}</p>}
              <div className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-sage/30 bg-white p-4">
                <label className="text-xs text-warm-gray">Поиск<input value={orderQuery} onChange={(event) => { setOrderQuery(event.target.value); setOrderLimit(20); }} placeholder="ФИО, почта или сумма" className="mt-1 block w-56 rounded-lg border border-sage/40 px-3 py-2 text-sm" /></label>
                <label className="text-xs text-warm-gray">Статус<select value={orderStatus} onChange={(event) => setOrderStatus(event.target.value)} className="mt-1 block rounded-lg border border-sage/40 px-3 py-2 text-sm"><option value="">Все</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                <label className="text-xs text-warm-gray">С даты<input type="date" value={orderFrom} onChange={(event) => setOrderFrom(event.target.value)} className="mt-1 block rounded-lg border border-sage/40 px-3 py-2 text-sm" /></label>
                <label className="text-xs text-warm-gray">По дату<input type="date" value={orderTo} onChange={(event) => setOrderTo(event.target.value)} className="mt-1 block rounded-lg border border-sage/40 px-3 py-2 text-sm" /></label>
                <Button size="sm" onClick={applyOrderFilter}>Показать</Button>
                <Button size="sm" onClick={() => void exportOrders()}>Скачать CSV</Button>
                {(orderFilter.from || orderFilter.to || orderFilter.status || orderQuery) && <button type="button" className="text-xs text-warm-gray underline" onClick={() => { setOrderFrom(''); setOrderTo(''); setOrderStatus(''); setOrderQuery(''); setOrderFilter({}); setOrderLimit(20); setRetryRevision((revision) => revision + 1); }}>Сбросить</button>}
              </div>
              <div className="bg-white rounded-2xl border border-sage/30 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream/60">
                  <tr>
                    <th className="text-left p-4 font-medium text-warm-gray">ID</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Клиент</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Товары</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Сумма</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Статус</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Дата</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.filter((order) => {
                    const query = orderQuery.trim().toLowerCase();
                    if (!query) return true;
                    const amount = String(order.totalAmount);
                    return order.customerName.toLowerCase().includes(query)
                      || (order.customerEmail || '').toLowerCase().includes(query)
                      || amount.includes(query.replace(/\s/g, '').replace(',', '.'));
                  }).slice(0, orderLimit).map((order) => (
                    <tr key={order.id} className="border-t border-sage/10">
                      <td className="p-4 text-charcoal">#{order.id}</td>
                      <td className="p-4">
                        <div className="text-charcoal">{order.customerName}</div>
                        <div className="text-xs text-warm-gray">{order.customerEmail}</div>
                      </td>
                      <td className="p-4 text-warm-gray">
                        {order.items.map((i) => `${i.productName} x${i.quantity}`).join(', ')}
                      </td>
                      <td className="p-4 font-medium text-charcoal">{order.totalAmount.toLocaleString('ru-RU')} ₽</td>
                      <td className="p-4">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[order.status] || ''}`}>
                          {statusLabels[order.status] || order.status}
                        </span>
                        {order.paymentStatus === 'succeeded' && (
                          <span className="block mt-1 text-xs px-2.5 py-1 rounded-full font-medium bg-emerald-100 text-emerald-700 w-fit">
                            Оплачен онлайн
                          </span>
                        )}
                        {order.paymentStatus === 'pending' && (
                          <span className="block mt-1 text-xs px-2.5 py-1 rounded-full font-medium bg-sky-100 text-sky-700 w-fit">
                            Ожидает оплаты
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-warm-gray">{formatOrderDateTime(order.createdAt)}</td>
                      <td className="p-4">
                        <select
                          value={order.status}
                          disabled={changingOrderStatus}
                          onChange={(e) => {
                            const statusMap: Record<string, number> = {
                              Pending: 0, Confirmed: 1, Processing: 2, Shipped: 3, Delivered: 4, Cancelled: 5,
                            };
                            handleStatusChange(order.id, statusMap[e.target.value] ?? 0);
                          }}
                          className="text-xs border border-sage/40 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-forest"
                        >
                          {Object.keys(statusLabels).map((s) => (
                            <option key={s} value={s}>{statusLabels[s]}</option>
                          ))}
                        </select>
                        <button type="button" className="ml-2 text-xs text-forest underline" onClick={() => { void api.admin.getOrder(order.id).then(setSelectedOrder).catch(() => alert('Не удалось загрузить заказ')); }}>Подробнее</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {orders.length === 0 && <p className="p-8 text-center text-warm-gray">Заказов пока нет</p>}
              {orders.length > orderLimit && <div className="border-t border-sage/10 p-4 text-center"><button type="button" className="text-sm text-forest underline" onClick={() => setOrderLimit((limit) => limit + 20)}>Показать ещё</button></div>}
              </div>
              {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
            </div>
          )}

          {/* Products */}
          {tab === 'products' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-heading text-lg font-bold text-charcoal">Товары ({products.length})</h2>
                <Button size="sm" onClick={() => setEditingProduct({ name: '', slug: '', description: '', category: ProductCategory.Health, isAvailable: true, imageUrls: [], sortOrder: 0 })}>
                  + Добавить товар
                </Button>
              </div>

              {editingProduct && (
                <div className="bg-white rounded-2xl border border-sage/30 p-6 mb-6 space-y-4">
                  <h3 className="font-heading text-sm font-bold text-charcoal uppercase tracking-wider">
                    {editingProduct.id ? 'Редактировать товар' : 'Новый товар'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      placeholder="Название *"
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      placeholder="Slug (URL) *"
                      value={editingProduct.slug || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      placeholder="Цена"
                      type="number"
                      value={editingProduct.price ?? ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) || null })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      placeholder="Скидочная цена"
                      type="number"
                      value={editingProduct.discountPrice ?? ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, discountPrice: e.target.value ? Number(e.target.value) : null })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      placeholder="Цена упаковки"
                      type="number"
                      value={editingProduct.packagePrice ?? ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, packagePrice: e.target.value ? Number(e.target.value) : null })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    />
                    <select
                      value={editingProduct.category ?? 0}
                      onChange={(e) => setEditingProduct({ ...editingProduct, category: Number(e.target.value) as ProductCategory })}
                      className="px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                    >
                      <option value={0}>Здоровье</option>
                      <option value={1}>Красота</option>
                      <option value={2}>Акции</option>
                    </select>
                  </div>
                  <label className="block text-sm text-charcoal">Фото сертификата
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (!file) return;
                      void api.admin.uploadImage(file).then(({ url }) => setEditingProduct((current) => current ? { ...current, certificateImageUrl: url } : current)).catch((err) => alert(err instanceof ApiError ? err.message : 'Не удалось загрузить сертификат'));
                    }} />
                    {editingProduct.certificateImageUrl && <img src={editingProduct.certificateImageUrl} alt="" className="mt-2 h-24 rounded-lg object-contain" />}
                  </label>
                  <input
                    placeholder="Краткое описание"
                    value={editingProduct.shortDescription || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, shortDescription: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                  />
                  <AutoResizeTextarea
                    placeholder="Полное описание *"
                    rows={3}
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest resize-y"
                  />
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-charcoal">Раскрывающиеся блоки карточки</h4>
                      <p className="mt-1 text-sm text-warm-gray">
                        Заголовки и тексты меняются только у этого товара. Если текст пустой, блок не показывается.
                      </p>
                    </div>
                    {productDetailSections.map(({ titleKey, contentKey, defaultTitle }) => (
                      <fieldset key={contentKey} className="rounded-xl border border-sage/30 p-4 space-y-3">
                        <legend className="px-1 text-sm font-medium text-charcoal">Блок «{defaultTitle}»</legend>
                        <label className="block text-sm text-charcoal">
                          Заголовок блока «{defaultTitle}»
                          <input
                            value={editingProduct[titleKey] ?? defaultTitle}
                            onChange={(e) => setEditingProduct({ ...editingProduct, [titleKey]: e.target.value })}
                            placeholder={defaultTitle}
                            maxLength={120}
                            className="mt-1 w-full px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest"
                          />
                        </label>
                        <p className="text-xs text-warm-gray">Пустой заголовок вернёт название «{defaultTitle}».</p>
                        <label className="block text-sm text-charcoal">
                          Текст блока «{defaultTitle}»
                          <AutoResizeTextarea
                            rows={3}
                            value={editingProduct[contentKey] || ''}
                            onChange={(e) => setEditingProduct({ ...editingProduct, [contentKey]: e.target.value })}
                            className="mt-1 w-full px-4 py-2.5 rounded-xl border border-sage/40 bg-offwhite text-sm focus:outline-none focus:border-forest resize-y"
                          />
                        </label>
                      </fieldset>
                    ))}
                  </div>
                  <ImageUploadField
                    label="Фото товара"
                    value={editingProduct.imageUrls?.[0] || ''}
                    onChange={(url) => setEditingProduct({
                      ...editingProduct,
                      imageUrls: url ? [url, ...(editingProduct.imageUrls?.slice(1) ?? [])] : (editingProduct.imageUrls?.slice(1) ?? []),
                    })}
                    hint="Главное фото в каталоге и на странице товара. Выберите файл на компьютере или телефоне — JPG, PNG или WEBP, до 8 МБ."
                  />
                  <div className="flex gap-3">
                    <Button size="sm" onClick={handleSaveProduct}>Сохранить</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingProduct(null)}>Отмена</Button>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-sage/30 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-cream/60">
                    <tr>
                      <th className="text-left p-4 font-medium text-warm-gray">ID</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Название</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Категория</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Цена</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Статус</th>
                      <th className="text-left p-4 font-medium text-warm-gray">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id} className="border-t border-sage/10">
                        <td className="p-4 text-charcoal">{p.id}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            {p.imageUrls[0] && <img src={p.imageUrls[0]} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                            <span className="text-charcoal font-medium">{p.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-warm-gray">{p.category === ProductCategory.Health ? 'Здоровье' : p.category === ProductCategory.Beauty ? 'Красота' : 'Акции'}</td>
                        <td className="p-4 text-charcoal">{p.price?.toLocaleString('ru-RU')} ₽</td>
                        <td className="p-4">
                          <span className={`text-xs px-2 py-1 rounded-full ${p.isAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {p.isAvailable ? 'В наличии' : 'Нет'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-xs text-charcoal"><input type="checkbox" checked={p.isAvailable} onChange={() => { void api.admin.updateProduct(p.id, { ...p, isAvailable: !p.isAvailable }).then(() => setProducts((prev) => prev.map((item) => item.id === p.id ? { ...item, isAvailable: !item.isAvailable } : item))).catch((err) => alert(err instanceof ApiError ? err.message : 'Не удалось изменить доступность')); }} />активно</label>
                            <button type="button" onClick={() => moveProduct(products.indexOf(p), -1)} className="text-xs text-forest hover:underline">Вверх</button>
                            <button type="button" onClick={() => moveProduct(products.indexOf(p), 1)} className="text-xs text-forest hover:underline">Вниз</button>
                            <button onClick={() => setEditingProduct(p)} className="text-xs text-forest hover:underline">Ред.</button>
                            <button onClick={() => handleDeleteProduct(p.id)} className="text-xs text-red-500 hover:underline">Удал.</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Blog */}
          {tab === 'blog' && <AdminBlogPanel />}
          {tab === 'doctors' && <AdminDoctorsPanel />}

          {/* Reviews */}
          {tab === 'reviews' && (
            <div className="bg-white rounded-2xl border border-sage/30 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream/60">
                  <tr>
                    <th className="text-left p-4 font-medium text-warm-gray">Автор</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Текст</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Рейтинг</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Продукты</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Статус</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <tr key={r.id} className="border-t border-sage/10">
                      <td className="p-4 text-charcoal font-medium">{r.authorName}</td>
                      <td className="p-4 text-warm-gray max-w-xs truncate">{r.text}</td>
                      <td className="p-4 text-charcoal">{'★'.repeat(r.rating)}</td>
                      <td className="p-4"><ReviewGroupEditor review={r} onSaved={keys => setReviews(prev => prev.map(item => item.id === r.id ? { ...item, productId: null, productGroupKeys: keys } : item))} /></td>
                      <td className="p-4">
                        <span className={`text-xs px-2 py-1 rounded-full ${r.isApproved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {r.isApproved ? 'Одобрен' : 'На модерации'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button onClick={() => handleApproveReview(r.id)} className="text-xs text-forest hover:underline">Одобрить</button>
                          <button onClick={() => handleDeleteReview(r.id)} className="text-xs text-red-500 hover:underline">Удалить</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {reviews.length === 0 && <p className="p-8 text-center text-warm-gray">Отзывов пока нет</p>}
            </div>
          )}

          {/* Users */}
          {tab === 'users' && (
            <div className="bg-white rounded-2xl border border-sage/30 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream/60">
                  <tr>
                    <th className="text-left p-4 font-medium text-warm-gray">ID</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Имя</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Email</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Телефон</th>
                    <th className="text-left p-4 font-medium text-warm-gray">Роль</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-sage/10">
                      <td className="p-4 text-charcoal">{u.id}</td>
                      <td className="p-4 text-charcoal font-medium">{u.firstName} {u.lastName}</td>
                      <td className="p-4 text-warm-gray">{u.email}</td>
                      <td className="p-4 text-warm-gray">{u.phone || '—'}</td>
                      <td className="p-4">
                        <span className={`text-xs px-2 py-1 rounded-full ${u.role === 'Admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                          {u.role === 'Admin' ? 'Админ' : 'Клиент'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Content (Site Texts) */}
          {tab === 'promos' && <CheckoutOptionsPanel />}

          {tab === 'content' && (
            <>
              <AudienceLinksPanel />
              <ContentTab
                texts={texts}
                onOpenProducts={() => setTab('products')}
                onSaved={(key, value) => {
                  updateText(key, value);
                  setTexts((prev) =>
                    prev.some((t) => t.key === key)
                      ? prev.map((t) => (t.key === key ? { ...t, value } : t))
                      : [...prev, { key, value }],
                  );
                }}
              />
          <EmailSettingsPanel />
            </>
          )}
        </motion.div>}
      </div>
    </main>
  );
}
