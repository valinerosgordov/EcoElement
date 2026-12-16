import { useState, useRef, useEffect, useMemo } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { CdekCityInput } from '../components/ui/CdekCityInput';
import { PickupPointMap } from '../components/ui/PickupPointMap';
import { useDelivery } from '../checkout/useDelivery';
import { AddressInput } from '../components/ui/AddressInput';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { api, ApiError } from '../services/api';
import { buildCdekSelection, isValidOption, pointMatchesOption, PROVIDER_BY_METHOD, requiresDeliveryPoint } from '../checkout/deliveryState';
import {
  formatShippingAddress, resolveCheckoutContact,
} from '../checkout/orderSummary';
import type { CheckoutContact } from '../checkout/orderSummary';
import { rememberOrderPaymentToken } from '../checkout/paymentAccess';
import { cartPackagingPrice, cartProductsSubtotal, sellingPrice } from '../content/productPrice.ts';
import { ProductCategory, type DeliveryPoint, type InformationSource } from '../types';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const { items, clearCart, refreshProducts } = useCartStore();
  const [contactOverrides, setContactOverrides] = useState<Partial<CheckoutContact>>({});
  const contact = resolveCheckoutContact(isAuthenticated ? user : null, contactOverrides);
  const [form, setForm] = useState({
    shippingAddress: '',
    comment: '',
  });
  const [informationSources, setInformationSources] = useState<InformationSource[]>([]);
  const [informationSource, setInformationSource] = useState('');
  const [informationSourceCustom, setInformationSourceCustom] = useState('');
  const [pointQuery, setPointQuery] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoAppliesToPromotionalProducts, setPromoAppliesToPromotionalProducts] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [delivery, dispatchDelivery] = useDelivery(form.shippingAddress);
  const {
    city, method: deliveryMethod, options: deliveryOptions, selectedOption,
    pickupPoints, selectedPoint, loading: loadingDelivery, error: deliveryError,
    selectedCity,
  } = delivery;
  const [agreePdn, setAgreePdn] = useState(false);
  const [agreeOffer, setAgreeOffer] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const orderCompleted = useRef(false);
  const yandexQuoteRequest = useRef(0);

  const needsPoint = requiresDeliveryPoint(selectedOption);
  const availablePoints = useMemo(() => pickupPoints.filter(point => pointMatchesOption(point, selectedOption)), [pickupPoints, selectedOption]);
  const providerOptions = deliveryOptions.filter(option => option.provider === PROVIDER_BY_METHOD[deliveryMethod] && isValidOption(option) && (deliveryMethod !== 'cdek' || [136, 137, 368].includes(option.tariffCode ?? 0)));
  const [yandexPoints, setYandexPoints] = useState<DeliveryPoint[]>([]);
  const [yandexPoint, setYandexPoint] = useState<DeliveryPoint | null>(null);
  const [yandexQuote, setYandexQuote] = useState<{ price: number; days: number; address: string } | null>(null);
  const [yandexLoading, setYandexLoading] = useState(false);
  const [yandexQuery, setYandexQuery] = useState('');
  const deliveryCost = deliveryMethod === 'yandex' ? (yandexQuote?.price ?? 0) : (selectedOption?.price ?? 0);
  const subtotal = cartProductsSubtotal(items);
  const packagingPrice = cartPackagingPrice(items);
  const total = Math.max(0, subtotal + packagingPrice + deliveryCost - promoDiscount);
  const pointQueryNormalized = pointQuery.trim().toLocaleLowerCase('ru-RU');
  const visiblePoints = useMemo(() => availablePoints.filter((point) => !pointQueryNormalized || [point.code, point.name, point.address].filter(Boolean).join(' ').toLocaleLowerCase('ru-RU').includes(pointQueryNormalized)), [availablePoints, pointQueryNormalized]);
  const yandexQueryNormalized = yandexQuery.trim().toLocaleLowerCase('ru-RU');
  const visibleYandexPoints = useMemo(() => yandexPoints.filter((point) => !yandexQueryNormalized || [point.name, point.address].filter(Boolean).join(' ').toLocaleLowerCase('ru-RU').includes(yandexQueryNormalized)), [yandexPoints, yandexQueryNormalized]);

  const selectYandexPoint = (point: DeliveryPoint) => {
    const requestId = ++yandexQuoteRequest.current;
    setYandexPoint(point);
    setYandexQuote(null);
    api.delivery.getYandexPrice(point.code)
      .then((quote) => { if (requestId === yandexQuoteRequest.current) setYandexQuote(quote); })
      .catch(() => { if (requestId === yandexQuoteRequest.current) setYandexQuote(null); });
  };
  useEffect(() => {
    api.products.getAll().then(refreshProducts).catch(() => {});
  }, [refreshProducts]);

  useEffect(() => {
    setPointQuery('');
  }, [city, selectedOption]);

  useEffect(() => {
    api.content.getInformationSources().then(setInformationSources).catch(() => setInformationSources([]));
  }, []);

  useEffect(() => {
    if (deliveryMethod !== 'yandex' || city.trim().length < 2) {
      yandexQuoteRequest.current++;
      setYandexPoints([]);
      setYandexPoint(null);
      setYandexQuote(null);
      return;
    }
    let cancelled = false;
    yandexQuoteRequest.current++;
    setYandexLoading(true);
    setYandexPoint(null);
    setYandexQuote(null);
    const timer = window.setTimeout(() => {
      api.delivery.getYandexPoints(city.trim())
        .then((points) => { if (!cancelled) setYandexPoints(points); })
        .catch(() => { if (!cancelled) setYandexPoints([]); })
        .finally(() => { if (!cancelled) setYandexLoading(false); });
    }, 400);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [deliveryMethod, city]);

  const applyPromoCode = async () => {
    const value = promoInput.trim();
    if (!value) return;
    setPromoError('');
    try {
      const quote = await api.content.validatePromoCode(value, items.map((item) => ({ productId: item.product.id, quantity: item.quantity })));
      setPromoCode(quote.code);
      setPromoDiscount(quote.discountAmount);
      setPromoAppliesToPromotionalProducts(quote.appliesToPromotionalProducts);
    } catch (err) {
      setPromoCode('');
      setPromoDiscount(0);
      setPromoAppliesToPromotionalProducts(false);
      setPromoError(err instanceof ApiError ? err.message : 'Не удалось проверить промокод');
    }
  };

  // Early return AFTER all hooks
  if (items.length === 0 && !orderCompleted.current) return <Navigate to="/products" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (deliveryMethod === 'cdek' && !selectedCity) {
      setError('Выберите город СДЭК с нужным регионом из списка');
      return;
    }
    if (!String(contact.lastName || '').trim() || !String(contact.name || '').trim()) {
      setError('Укажите фамилию и имя');
      return;
    }
    if (!isAuthenticated && !String(contact.email || '').trim()) {
      setError('Укажите электронную почту');
      return;
    }

    if (deliveryMethod === 'yandex') {
      if (city.trim().length < 2 || yandexLoading) {
        setError('Укажите город и дождитесь списка пунктов Яндекса');
        return;
      }
      if (!yandexPoint || yandexQuote == null) {
        setError('Выберите пункт выдачи Яндекса');
        return;
      }
    } else if (city.trim().length < 2 || loadingDelivery) {
      setError('Укажите город и дождитесь расчёта доставки');
      return;
    } else if (needsPoint && !selectedPoint) {
      setError('Выберите пункт выдачи');
      return;
    } else if (!selectedOption) {
      setError('Выберите способ доставки');
      return;
    } else if (!needsPoint && !form.shippingAddress.trim()) {
      setError('Введите адрес доставки');
      return;
    }

    const cdekSelection = deliveryMethod === 'cdek' && selectedOption ? buildCdekSelection(selectedOption, selectedPoint, form.shippingAddress) : null;
    if (deliveryMethod === 'cdek' && (!cdekSelection || !selectedCity || cdekSelection.cityCode !== selectedCity.code)) {
      setError('Выберите тариф СДЭК и подходящий пункт выдачи или укажите адрес доставки');
      return;
    }

    const yandexSelection = deliveryMethod === 'yandex' && yandexPoint && yandexQuote
      ? { city: city.trim(), address: yandexQuote.address || yandexPoint.address, taxiClass: 'self_pickup', pointId: yandexPoint.code }
      : null;
    if (deliveryMethod === 'yandex' && !yandexSelection) {
      setError('Выберите пункт выдачи Яндекса');
      return;
    }

    const source = informationSourceCustom.trim() || informationSource.trim();
    if (!source) {
      setError('Укажите источник получения информации');
      return;
    }

    if (!agreePdn || !agreeOffer) {
      setError('Подтвердите согласие на обработку персональных данных и условия оферты');
      return;
    }

    setSubmitting(true);

    const recipientName = `${String(contact.lastName || '').trim()} ${String(contact.name || '').trim()}`;
    const address = deliveryMethod === 'yandex' && yandexPoint
      ? `ПВЗ Яндекс: ${yandexQuote?.address || yandexPoint.address}`
      : needsPoint && selectedPoint
      ? `${selectedOption?.deliveryMode === 7 ? 'Постамат' : 'ПВЗ'} ${selectedPoint.provider} ${selectedPoint.code}: ${formatShippingAddress(city, selectedPoint.address)}`
      : formatShippingAddress(city, form.shippingAddress);

    const deliveryInfo = deliveryMethod === 'yandex'
      ? `[Яндекс] ПВЗ ${yandexPoint?.name ?? ''} — ${yandexQuote?.price ?? 0}₽`
      : `[${selectedOption?.provider}] ${selectedOption?.name}${needsPoint && selectedPoint ? `, ПВЗ ${selectedPoint.code}` : ''} — ${selectedOption?.price}₽`;

    try {
      const orderItems = items.map((i) => ({ productId: i.product.id, quantity: i.quantity }));
      let createdOrder;

      if (isAuthenticated) {
        createdOrder = await api.orders.create({
          recipientName,
          shippingAddress: address,
          phone: contact.phone,
          comment: [deliveryInfo, form.comment].filter(Boolean).join('\n'),
          expectedTotalAmount: total,
          deliveryCost,
          deliveryProvider: deliveryMethod,
          cdek: cdekSelection ?? undefined,
          yandex: yandexSelection ?? undefined,
          paymentMethod: 'online',
          informationSource: source,
          promoCode: promoCode || undefined,
          agreePersonalData: agreePdn,
          agreeOffer,
          items: orderItems,
        });
      } else {
        createdOrder = await api.orders.createGuest({
          name: recipientName,
          phone: contact.phone,
          email: contact.email || undefined,
          shippingAddress: address,
          comment: [deliveryInfo, form.comment].filter(Boolean).join('\n'),
          expectedTotalAmount: total,
          deliveryCost,
          deliveryProvider: deliveryMethod,
          cdek: cdekSelection ?? undefined,
          yandex: yandexSelection ?? undefined,
          paymentMethod: 'online',
          informationSource: source,
          promoCode: promoCode || undefined,
          agreePersonalData: agreePdn,
          agreeOffer,
          items: orderItems,
        });
      }

      rememberOrderPaymentToken(createdOrder.id, createdOrder.paymentAccessToken);
      orderCompleted.current = true;
      clearCart();

      try {
        const initiation = await api.payments.initiate(createdOrder.id, createdOrder.paymentAccessToken);
        // Full navigation (not SPA) — the gateway page is an external site.
        window.location.assign(initiation.confirmationUrl);
        return;
      } catch {
        // The order is placed; the return page offers a payment retry.
        navigate(`/payment/result?orderId=${createdOrder.id}`, { replace: true });
        return;
      }
    } catch (err) {
      // Surface the real reason (insufficient bonuses, unavailable product, missing
      // consent, etc.) instead of a generic message.
      setError(err instanceof ApiError ? err.message : 'Ошибка при оформлении заказа');
      api.products.getAll().then(refreshProducts).catch(() => {});
      setPromoCode('');
      setPromoDiscount(0);
      setPromoAppliesToPromotionalProducts(false);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "field-m";

  return (
    <main className="min-h-screen bg-surface-soft pt-8 pb-16 lg:pt-12">
      <div className="shell">
        <nav className="t-body text-muted">
          <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
          <span className="mx-2">/</span>
          <Link to="/cart" className="no-underline text-muted hover:text-primary">Корзина</Link>
          <span className="mx-2">/</span>
          <span className="text-subtle">Оформление заказа</span>
        </nav>

        <h1 className="mt-8 mb-10 m-0" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>Оформление заказа</h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-12 items-start">
          <div className="order-2 lg:order-1 space-y-5">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="bg-red-50 text-danger text-[13px] px-4 py-3 rounded-[12px]">{error}</div>}

              {/* Contact info */}
              <div className="card-m p-6">
                <h2 className="t-h3 mb-6">Контактные данные</h2>
                {!isAuthenticated && (
                  <p className="text-[13px] text-warm-gray mb-3">
                    Есть аккаунт? <Link to="/login" className="text-primary font-medium">Войти</Link>
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Фамилия *</label>
                    <input type="text" required autoComplete="family-name" value={contact.lastName} onChange={(e) => setContactOverrides(previous => ({ ...previous, lastName: e.target.value }))} className={inputClass} placeholder="Фамилия" />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Имя *</label>
                    <input type="text" required autoComplete="given-name" value={contact.name} onChange={(e) => setContactOverrides(previous => ({ ...previous, name: e.target.value }))} className={inputClass} placeholder="Имя" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Телефон *</label>
                    <input type="tel" required value={contact.phone} onChange={(e) => setContactOverrides(previous => ({ ...previous, phone: e.target.value }))} className={inputClass} placeholder="+7 (999) 123-45-67" />
                  </div>
                </div>
                {!isAuthenticated && (
                  <div className="mt-3">
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Email *</label>
                    <input type="email" required value={contact.email} onChange={(e) => setContactOverrides(previous => ({ ...previous, email: e.target.value }))} className={inputClass} placeholder="your@email.com" />
                  </div>
                )}
              </div>

              {/* Delivery */}
              <div className="card-m p-6">
                <h2 className="t-h3 mb-6">Доставка</h2>

                <div className="mb-4">
                  <CdekCityInput delivery={delivery} dispatch={dispatchDelivery} className={inputClass} required />
                </div>

                {/* Method tabs */}
                <div className="flex gap-2 mb-4">
                  {([
                    { key: 'cdek' as const, label: 'СДЭК' },
                    { key: 'yandex' as const, label: 'Яндекс' },
                    { key: 'dalli' as const, label: 'Dalli' },
                  ]).map((m) => (
                    <button key={m.key} type="button" onClick={() => dispatchDelivery({ type: 'methodChanged', method: m.key })}
                      className={`px-5 py-3 text-[15px] rounded-[12px] transition-colors ${
                        deliveryMethod === m.key ? 'bg-primary text-white' : 'bg-white text-muted hover:text-primary border border-line'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {loadingDelivery && (selectedCity || deliveryMethod !== 'cdek') && <p className="text-[13px] text-warm-gray py-2">Расчёт стоимости...</p>}

                {deliveryMethod !== 'yandex' && !loadingDelivery && (selectedCity || deliveryMethod !== 'cdek') && city.trim().length >= 2 && (deliveryError || providerOptions.length === 0) && (
                  <p className="text-[13px] text-red-600 py-2">
                    Не удалось рассчитать доставку для этого города. Проверьте название города или выберите другую службу доставки.
                  </p>
                )}

                {/* Delivery options */}
                {providerOptions.length > 0 && (
                  <div className="space-y-2 mb-4">
                    {providerOptions
                      .map((opt, i) => (
                      <label key={i} className={`flex items-center justify-between p-3 rounded-[12px] border cursor-pointer transition-colors ${
                        selectedOption === opt ? 'border-primary bg-primary/5' : 'border-border hover:border-border-dark'
                      }`}>
                        <div className="flex items-center gap-3">
                          <input type="radio" name="delivery" checked={selectedOption === opt} onChange={() => dispatchDelivery({ type: 'optionSelected', option: opt })} className="accent-primary" />
                          <div>
                            <p className="text-[13px] font-medium text-charcoal">{opt.name}</p>
                            {opt.deliveryDays && <p className="text-[12px] text-warm-gray">{opt.deliveryDays}</p>}
                          </div>
                        </div>
                        <span className="text-[14px] font-semibold text-charcoal">{opt.price.toLocaleString('ru-RU')} ₽</span>
                      </label>
                    ))}
                  </div>
                )}

                {deliveryMethod === 'yandex' && (
                  <div className="mb-4">
                    <p className="text-[13px] text-warm-gray mb-2">Выберите пункт выдачи Яндекса</p>
                    {yandexLoading && <p className="text-[13px] text-warm-gray py-2">Ищем пункты выдачи...</p>}
                    {!yandexLoading && city.trim().length >= 2 && yandexPoints.length === 0 && (
                      <p className="text-[13px] text-red-600 py-2">В этом городе не нашлось пунктов выдачи Яндекса.</p>
                    )}
                    {yandexPoints.length > 0 && (
                      <>
                        <input type="search" value={yandexQuery} onChange={(event) => setYandexQuery(event.target.value)} placeholder="Поиск по адресу" className={`${inputClass} mb-3`} autoComplete="off" />
                        {visibleYandexPoints.length === 0 ? <p className="text-[13px] text-warm-gray">По этому запросу пункты не найдены.</p> : (
                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            <PickupPointMap points={visibleYandexPoints} selectedPoint={yandexPoint} provider="Яндекс" onSelect={selectYandexPoint} />
                            <div data-lenis-prevent className="space-y-2 max-h-[420px] overflow-y-auto overscroll-y-contain pr-1">
                              {visibleYandexPoints.map((pt) => (
                                <label key={pt.code} className={`flex items-start gap-3 p-3 rounded-[12px] border cursor-pointer ${yandexPoint?.code === pt.code ? 'border-primary bg-primary/5' : 'border-border'}`}>
                                  <input type="radio" name="yandex-pickup" checked={yandexPoint?.code === pt.code} onChange={() => selectYandexPoint(pt)} className="accent-primary mt-0.5" />
                                  <div>
                                    <p className="text-[13px] font-medium text-charcoal">{pt.type === 'POSTAMAT' ? 'Постамат' : 'Пункт выдачи'} · {pt.name}</p>
                                    <p className="text-[12px] text-warm-gray">{pt.address}</p>
                                    {yandexPoint?.code === pt.code && yandexQuote && <p className="text-[12px] text-charcoal mt-1">{yandexQuote.price.toLocaleString('ru-RU')} ₽, {yandexQuote.days > 0 ? `${yandexQuote.days} дн.` : 'срок уточняется'}</p>}
                                  </div>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Pickup points */}
                {needsPoint && <p className="text-[13px] text-warm-gray mb-2">{selectedOption?.deliveryMode === 7 ? 'Выберите постамат' : 'Выберите пункт выдачи СДЭК'}</p>}
                {needsPoint && availablePoints.length === 0 && !loadingDelivery && <p role="alert" className="text-[13px] text-red-600 mb-4">Для выбранного тарифа нет доступных пунктов. Выберите другой тариф или город.</p>}
                {needsPoint && availablePoints.length > 0 && (
                  <div className="mb-4">
                  <input
                    type="search"
                    value={pointQuery}
                    onChange={(event) => setPointQuery(event.target.value)}
                    placeholder="Поиск по адресу или коду"
                    className={`${inputClass} mb-3`}
                    autoComplete="off"
                  />
                  {visiblePoints.length === 0 ? <p className="text-[13px] text-warm-gray m-0">Ничего не найдено</p> : (
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      <PickupPointMap points={visiblePoints} selectedPoint={selectedPoint} provider="СДЭК" onSelect={(point) => dispatchDelivery({ type: 'pointSelected', point })} />
                      <div data-lenis-prevent className="space-y-2 max-h-[420px] overflow-y-auto overscroll-y-contain pr-1">
                        {visiblePoints.map((pt) => (
                          <label key={pt.code} className={`flex items-start gap-3 p-3 rounded-[12px] border cursor-pointer transition-colors ${
                            selectedPoint?.code === pt.code ? 'border-primary bg-primary/5' : 'border-border hover:border-border-dark'
                          }`}>
                            <input type="radio" name="pickup" checked={selectedPoint?.code === pt.code} onChange={() => dispatchDelivery({ type: 'pointSelected', point: pt })} className="accent-primary mt-0.5" />
                            <div>
                              <p className="text-[13px] font-medium text-charcoal">{pt.type === 'POSTAMAT' ? 'Постамат' : 'Пункт выдачи'} · {pt.name}</p>
                              <p className="text-[12px] text-warm-gray">{pt.address}</p>
                              {pt.workSchedule && <p className="text-[11px] text-warm-gray/60">{pt.workSchedule}</p>}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  </div>
                )}

                {deliveryMethod !== 'yandex' && !needsPoint && (
                  <div>
                    <AddressInput
                      label="Адрес доставки *"
                      value={form.shippingAddress}
                      onChange={(v) => setForm({ ...form, shippingAddress: v })}
                      onCityDetected={(detectedCity) => { if (detectedCity.trim().toLocaleLowerCase('ru-RU') !== city.trim().toLocaleLowerCase('ru-RU')) dispatchDelivery({ type: 'cityChanged', city: detectedCity }); }}
                      required
                      className={inputClass}
                      placeholder="Начните вводить адрес..."
                    />
                  </div>
                )}
              </div>

              {/* Payment */}
              <div className="card-m p-6">
                <h2 className="t-h3 mb-6">Оплата</h2>
                <div className="rounded-[12px] border border-primary bg-primary/5 p-3">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-[13px] font-medium text-charcoal">Онлайн-оплата</p>
                      <p className="text-[12px] text-warm-gray">Товары и доставка оплачиваются вместе банковской картой или через СБП — на защищённой странице ЮKassa</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Information source */}
              <div className="card-m p-6">
                <label htmlFor="information-source" className="block text-[12px] font-semibold text-charcoal mb-2">Источник получения информации *</label>
                <select id="information-source" value={informationSource} onChange={(event) => setInformationSource(event.target.value)} className={inputClass}>
                  <option value="">Выберите вариант</option>
                  {informationSources.map((source) => <option key={source.id} value={source.name}>{source.name}</option>)}
                </select>
                <input
                  type="text"
                  value={informationSourceCustom}
                  onChange={(event) => setInformationSourceCustom(event.target.value)}
                  placeholder="Ваш вариант"
                  maxLength={200}
                  className={`${inputClass} mt-3`}
                  autoComplete="off"
                />
              </div>

              {/* Promo code */}
              <div className="card-m p-6">
                <label htmlFor="promo-code" className="block text-[12px] font-semibold text-charcoal mb-2">Промокод</label>
                <div className="flex gap-2">
                  <input id="promo-code" value={promoInput} onChange={(event) => setPromoInput(event.target.value.toUpperCase())} className={`${inputClass} flex-1`} placeholder="Введите промокод" />
                  <button type="button" onClick={() => void applyPromoCode()} className="btn-m btn-m-outline shrink-0">Применить</button>
                </div>
                {promoCode && <p className="mt-2 text-[12px] text-success">Промокод применён: −{promoDiscount.toLocaleString('ru-RU')} ₽{!promoAppliesToPromotionalProducts && items.some((item) => item.product.category === ProductCategory.Promotions) ? ' (не действует на акционные товары)' : ''}</p>}
                {promoError && <p role="alert" className="mt-2 text-[12px] text-accent">{promoError}</p>}
              </div>

              {/* Comment */}
              <div className="card-m p-6">
                <label className="block text-[12px] font-semibold text-charcoal mb-1">Комментарий</label>
                <textarea rows={2} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })}
                  className={`${inputClass} resize-none`} placeholder="Пожелания к заказу" />
              </div>

              {/* Consent — required to place an order */}
              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={agreePdn} onChange={(e) => setAgreePdn(e.target.checked)} className="accent-accent mt-0.5 w-4 h-4 shrink-0" />
                  <span className="text-[12px] text-warm-gray leading-snug">
                    Я соглашаюсь на обработку персональных данных и с условиями{' '}
                    <Link to="/legal/privacy" target="_blank" className="text-primary hover:underline">политики конфиденциальности</Link>
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={agreeOffer} onChange={(e) => setAgreeOffer(e.target.checked)} className="accent-accent mt-0.5 w-4 h-4 shrink-0" />
                  <span className="text-[12px] text-warm-gray leading-snug">
                    Я принимаю условия{' '}
                    <Link to="/legal/offer" target="_blank" className="text-primary hover:underline">оферты</Link>
                  </span>
                </label>
              </div>

              <button type="submit" className="btn-m btn-m-red w-full disabled:opacity-60" disabled={submitting || loadingDelivery || !agreePdn || !agreeOffer}>
                {submitting
                  ? 'Переход к оплате…'
                  : `Оформить заказ — ${total.toLocaleString('ru-RU')} ₽`}
              </button>
              <p className="text-[11px] text-warm-gray text-center leading-snug">
                После оформления заказа вы перейдёте на защищённую страницу оплаты ЮKassa.
              </p>
            </form>
          </div>

          {/* Summary */}
          <div className="order-1 lg:order-none">
            <div className="card-m p-6 lg:sticky lg:top-28">
              <h2 className="t-h3 mb-5">Ваш заказ</h2>
              <div className="space-y-2 mb-3">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-[13px]">
                    <span className="text-warm-gray">{item.product.name} <span className="text-warm-gray/50">×{item.quantity}</span></span>
                    <span className="text-charcoal font-medium">{((sellingPrice(item.product) ?? 0) * item.quantity).toLocaleString('ru-RU')} ₽</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex justify-between text-[13px]"><span className="text-warm-gray">Товары</span><span className="text-charcoal font-medium">{subtotal.toLocaleString('ru-RU')} ₽</span></div>
                {packagingPrice > 0 && <div className="flex justify-between text-[13px]"><span className="text-warm-gray">Упаковка на весь заказ</span><span className="text-charcoal font-medium">{packagingPrice.toLocaleString('ru-RU')} ₽</span></div>}
              </div>

              {deliveryCost > 0 && (
                <div className="flex justify-between text-[13px] pt-2 border-t border-border">
                  <span className="text-warm-gray">Доставка ({selectedOption?.provider})</span>
                  <span className="text-charcoal font-medium">{deliveryCost.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}

              {promoDiscount > 0 && (
                <div className="flex justify-between text-[13px] pt-2 border-t border-border">
                  <span className="text-warm-gray">Скидка по промокоду</span>
                  <span className="text-success font-medium">−{promoDiscount.toLocaleString('ru-RU')} ₽</span>
                </div>
              )}

              <div className="flex justify-between pt-3 mt-3 border-t border-border">
                <span className="font-semibold text-charcoal">Итого</span>
                <span className="text-xl font-bold text-primary">{total.toLocaleString('ru-RU')} ₽</span>
              </div>

            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
