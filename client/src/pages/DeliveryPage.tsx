import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { api } from '../services/api';
import type { DeliveryOption, DeliveryPoint } from '../types';
import { SealBadge } from '../components/ui/SealBadge';

const faq = [
  { q: 'Какие сроки доставки по Москве?', a: 'Доставка СДЭК по Москве — 1–2 рабочих дня. Dalli — 1–3 рабочих дня.' },
  { q: 'Можно ли вернуть товар?', a: 'Да, возврат возможен в течение 14 дней с момента получения при сохранении товарного вида и упаковки.' },
  { q: 'Куда доставляет Dalli?', a: 'Dalli — курьерская доставка по Москве, Санкт-Петербургу, Московской и Ленинградской областям.' },
  { q: 'Как отследить заказ?', a: 'После отправки вы получите трек-номер. Отслеживание на сайте выбранной службы доставки.' },
];

const methods = [
  { title: 'СДЭК', desc: 'Курьерская доставка и пункты выдачи. 1–7 дней в зависимости от региона.', price: 'от 200 ₽' },
  { title: 'Яндекс', desc: 'Более 10 000 пунктов выдачи по России. Доставка 2–10 дней.', price: 'от 150 ₽' },
  { title: 'Dalli', desc: 'Курьерская доставка по Москве, СПб, Московской и Ленинградской областям.', price: 'от 370 ₽' },
];

// No acquiring is connected yet and the carriers are not integrated for cash on
// delivery — an order is a request the manager confirms and collects payment for.
// Keep this list to what the shop can actually accept; widen it once a provider is live.
const payments = [
  { title: 'Подтверждение заказа', desc: 'После оформления менеджер связывается с вами, уточняет доставку и присылает реквизиты для оплаты.' },
  { title: 'Перевод по реквизитам', desc: 'Для частных покупателей — оплата переводом по реквизитам, которые пришлёт менеджер.' },
  { title: 'По счёту', desc: 'Для юридических лиц — выставляем счёт, оплата безналичным переводом.' },
];

export function DeliveryPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [city, setCity] = useState('');
  const [options, setOptions] = useState<DeliveryOption[]>([]);
  const [points, setPoints] = useState<DeliveryPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleCalc = async () => {
    if (!city.trim()) return;
    setLoading(true);
    setSearched(true);
    const [optsRes, cdekRes] = await Promise.allSettled([
      api.delivery.calculate(city),
      api.delivery.getCdekPoints(city),
    ]);
    setOptions(optsRes.status === 'fulfilled' ? optsRes.value : []);
    setPoints(cdekRes.status === 'fulfilled' ? cdekRes.value : []);
    setLoading(false);
  };

  const inputCls = "field-m field-m-light";

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-8 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2">/</span>
            <span className="text-subtle">Доставка</span>
          </nav>

          <div className="mt-10 lg:mt-14">
            <span className="chip chip-ink">Способы доставки</span>
            <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>
              Мы доставляем по всей России
            </h1>
            <p className="t-body text-muted mt-5">Курьерская доставка и ПВЗ.</p>
          </div>

          <div className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
            {methods.map((m) => (
              <div key={m.title} className="grad-card rounded-[12px] p-6 text-white flex flex-col">
                <h3 className="text-white text-[24px] lg:text-[32px] leading-none m-0">{m.title}</h3>
                <p className="t-body text-white mt-4 m-0 flex-1">{m.desc}</p>
                <span className="t-body-lg text-white mt-6 tabular-nums">{m.price}</span>
              </div>
            ))}
          </div>

          {/* Live calculator */}
          <div className="mt-14 lg:mt-20 block-card grad-hero">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 p-5 sm:p-8 lg:p-12">
              <div className="text-white">
                <span className="chip chip-light">Калькулятор</span>
                <h2 className="text-white mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(28px, 3.75vw, 72px)' }}>
                  Рассчитать стоимость доставки
                </h2>
                <div className="mt-8 flex flex-col gap-3 max-w-[420px]">
                  <input
                    type="text" value={city} onChange={(e) => setCity(e.target.value)}
                    placeholder="Введите город"
                    onKeyDown={(e) => e.key === 'Enter' && handleCalc()}
                    className={inputCls}
                  />
                  <button type="button" onClick={handleCalc} disabled={loading} className="btn-m btn-m-primary w-full disabled:opacity-60">
                    {loading ? 'Расчёт…' : 'Рассчитать'}
                  </button>
                </div>

              {searched && !loading && options.length > 0 && (
                <div className="mt-6 space-y-2">
                  <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink mb-3">Варианты доставки в г. {city}</h4>
                  {options.map((opt, i) => (
                    <div key={i} className="flex items-center justify-between bg-surface rounded-xl px-4 py-3 border border-line">
                      <div>
                        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mint-deep mr-3">{opt.provider}</span>
                        <span className="text-[14px] text-ink">{opt.name}</span>
                        {opt.deliveryDays && <span className="text-[12px] text-muted ml-2 tabular-nums">({opt.deliveryDays})</span>}
                      </div>
                      <span className="font-display text-[15px] font-semibold text-ink tabular-nums">{opt.price.toLocaleString('ru-RU')} ₽</span>
                    </div>
                  ))}
                </div>
              )}

              {searched && !loading && options.length === 0 && (
                <p className="mt-5 text-muted text-[13px] text-center">Не удалось рассчитать доставку. Проверьте название города.</p>
              )}

              {searched && !loading && points.length > 0 && (
                <div className="mt-6 text-white">
                  <h4 className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink mb-3 tabular-nums">Пункты выдачи · {points.length}</h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {points.slice(0, 10).map((pt) => (
                      <div key={pt.code} className="bg-surface rounded-xl px-4 py-3 border border-line">
                        <p className="text-[13px] font-medium text-ink">
                          <span className="text-mint-deep text-[10px] uppercase tracking-[0.14em] mr-2">{pt.provider}</span>{pt.name}
                        </p>
                        <p className="text-[12px] text-muted mt-0.5">{pt.address}</p>
                        {pt.workSchedule && <p className="text-[11px] text-subtle mt-0.5">{pt.workSchedule}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>

              <div className="relative rounded-[24px] overflow-hidden min-h-[200px] lg:min-h-[400px]">
                <img src="/images/contacts-sea.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
                <SealBadge className="right-5 top-5 h-[104px] w-[104px]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Payment */}
      <section className="mt-14 lg:mt-24">
        <div className="shell">
          <span className="chip chip-ink">Оплата</span>
          <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(30px, 3.2vw, 48px)' }}>Способы оплаты</h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {payments.map((m) => (
              <div key={m.title} className="card-m p-6 h-full">
                <h3 className="t-h4 m-0">{m.title}</h3>
                <p className="t-body text-muted mt-3 m-0">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mt-14 lg:mt-24 pb-20">
        <div className="shell">
          <span className="chip chip-ink">FAQ</span>
          <h2 className="mt-4 lg:mt-6 mb-10 m-0" style={{ fontSize: 'clamp(30px, 3.2vw, 48px)' }}>Частые вопросы</h2>
          <div className="space-y-2">
            {faq.map((item, i) => (
              <AnimatedReveal key={i} delay={i * 0.05}>
                <div className="card-m overflow-hidden">
                  <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full px-6 py-5 text-left flex items-center justify-between gap-4">
                    <span className="t-body-lg text-ink">{item.q}</span>
                    <motion.svg
                      animate={{ rotate: openFaq === i ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="w-4 h-4 text-muted shrink-0"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </motion.svg>
                  </button>
                  <AnimatePresence initial={false}>
                    {openFaq === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 t-body text-muted">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
