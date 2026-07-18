import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';
import type { DeliveryOption, DeliveryPoint } from '../types';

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

const payments = [
  { title: 'Банковская карта', desc: 'Visa, Mastercard, Мир — безопасная оплата онлайн' },
  { title: 'При получении', desc: 'Оплата наличными или картой в пункте выдачи' },
  { title: 'По счёту', desc: 'Для юридических лиц — оплата по реквизитам' },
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

  const inputCls = "w-full px-4 py-3 rounded-md border border-line-strong bg-surface text-ink text-[14px] placeholder:text-subtle focus:border-mint-deep focus:ring-2 focus:ring-mint-deep/20 outline-none transition-all";

  return (
    <main className="min-h-screen bg-bg">
      {/* Page hero · light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink mb-6 transition-colors">
            <span aria-hidden="true">←</span> На главную
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              Доставка и оплата
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            Доставка и оплата
          </h1>
          <p className="text-muted text-[16px] mt-5 max-w-xl leading-relaxed">
            СДЭК, Яндекс и Dalli по всей России.
          </p>
        </div>
      </section>

      {/* Delivery methods */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="Способы доставки" title="Мы доставляем по всей России" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16 max-w-5xl mx-auto">
            {methods.map((m, i) => (
              <AnimatedReveal key={m.title} delay={i * 0.08}>
                <div className="bg-surface border border-line rounded-2xl p-7 h-full transition-colors hover:border-line-strong">
                  <h3 className="font-display text-[18px] font-semibold text-ink mb-2">{m.title}</h3>
                  <p className="text-muted text-[14px] leading-relaxed mb-5 min-h-[60px]">{m.desc}</p>
                  <span className="font-display text-xl font-semibold text-mint-deep tabular-nums">{m.price}</span>
                </div>
              </AnimatedReveal>
            ))}
          </div>

          {/* Live calculator */}
          <AnimatedReveal>
            <div className="bg-surface-soft border border-line rounded-2xl p-8 max-w-2xl mx-auto">
              <div className="flex items-center gap-3 mb-5">
                <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">Калькулятор</span>
                <span className="h-px w-8 bg-line-strong" />
              </div>
              <h3 className="font-display text-[20px] font-semibold text-ink mb-5">Рассчитать стоимость доставки</h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text" value={city} onChange={(e) => setCity(e.target.value)}
                  placeholder="Введите город"
                  onKeyDown={(e) => e.key === 'Enter' && handleCalc()}
                  className={inputCls}
                />
                <Button onClick={handleCalc} disabled={loading} arrow>
                  {loading ? 'Расчёт…' : 'Рассчитать'}
                </Button>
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
                <div className="mt-6">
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
          </AnimatedReveal>
        </div>
      </section>

      {/* Payment */}
      <section className="py-16 md:py-20 bg-surface-soft border-y border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="Оплата" title="Способы оплаты" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {payments.map((m, i) => (
              <AnimatedReveal key={m.title} delay={i * 0.08}>
                <div className="bg-surface border border-line rounded-2xl p-6 h-full transition-colors hover:border-line-strong">
                  <h4 className="font-display text-[16px] font-semibold text-ink mb-2">{m.title}</h4>
                  <p className="text-muted text-[13px] leading-relaxed">{m.desc}</p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="FAQ" title="Частые вопросы" />
          <div className="space-y-2">
            {faq.map((item, i) => (
              <AnimatedReveal key={i} delay={i * 0.05}>
                <div className="bg-surface border border-line rounded-2xl overflow-hidden transition-colors hover:border-line-strong">
                  <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full px-6 py-5 text-left flex items-center justify-between gap-4">
                    <span className="text-[15px] font-medium text-ink">{item.q}</span>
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
                        <p className="px-6 pb-5 text-muted text-[14px] leading-relaxed">{item.a}</p>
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
