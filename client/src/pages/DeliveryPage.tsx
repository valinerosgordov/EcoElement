import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';
import type { DeliveryOption, DeliveryPoint } from '../types';

const faq = [
  { q: 'Какие сроки доставки по Москве?', a: 'Доставка СДЭК по Москве — 1-2 рабочих дня. Boxberry — 2-3 рабочих дня.' },
  { q: 'Можно ли вернуть товар?', a: 'Да, возврат возможен в течение 14 дней с момента получения при сохранении товарного вида и упаковки.' },
  { q: 'Есть ли бесплатная доставка?', a: 'Бесплатная доставка при заказе от 5000 ₽.' },
  { q: 'Как отследить заказ?', a: 'После отправки вы получите трек-номер. Отслеживание на сайте СДЭК или Boxberry.' },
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
    try {
      const [opts, cdekPts, bbPts] = await Promise.all([
        api.delivery.calculate(city),
        api.delivery.getCdekPoints(city),
        api.delivery.getBoxberryPoints(city),
      ]);
      setOptions(opts);
      setPoints([...cdekPts, ...bbPts]);
    } catch {
      setOptions([]);
      setPoints([]);
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen">
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">Доставка и оплата</span>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Доставка и оплата</h1>
          <p className="text-white/55 text-base mt-4 max-w-xl mx-auto">СДЭК и Boxberry по всей России</p>
        </div>
      </section>

      {/* Delivery methods */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="Способы доставки" title="Мы доставляем по всей России" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {[
              { title: 'СДЭК', desc: 'Курьерская доставка и пункты выдачи. 1-7 дней в зависимости от региона.', price: 'от 200 ₽' },
              { title: 'Boxberry', desc: 'Более 10 000 пунктов выдачи по России. Доставка 2-10 дней.', price: 'от 150 ₽' },
              { title: 'Бесплатная доставка', desc: 'При заказе от 5 000 ₽ — доставка за наш счёт любым способом.', price: '0 ₽' },
            ].map((m, i) => (
              <AnimatedReveal key={m.title} delay={i * 0.1}>
                <div className="bg-cream rounded-[20px] p-7 h-full text-center">
                  <h3 className="text-lg font-semibold text-charcoal mb-2">{m.title}</h3>
                  <p className="text-warm-gray text-[14px] leading-relaxed mb-4">{m.desc}</p>
                  <span className="text-xl font-bold text-primary">{m.price}</span>
                </div>
              </AnimatedReveal>
            ))}
          </div>

          {/* Live calculator */}
          <AnimatedReveal>
            <div className="bg-cream rounded-[20px] p-8 max-w-2xl mx-auto">
              <h3 className="text-lg font-semibold text-charcoal mb-4 text-center">Рассчитать стоимость доставки</h3>
              <div className="flex gap-3">
                <input
                  type="text" value={city} onChange={e => setCity(e.target.value)}
                  placeholder="Введите город"
                  onKeyDown={e => e.key === 'Enter' && handleCalc()}
                  className="flex-1 px-4 py-2.5 rounded-[12px] border border-border bg-white text-charcoal text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none"
                />
                <Button onClick={handleCalc} disabled={loading}>
                  {loading ? 'Расчёт...' : 'Рассчитать'}
                </Button>
              </div>

              {searched && !loading && options.length > 0 && (
                <div className="mt-6 space-y-3">
                  <h4 className="text-[13px] font-semibold text-charcoal">Варианты доставки в г. {city}:</h4>
                  {options.map((opt, i) => (
                    <div key={i} className="flex items-center justify-between bg-white rounded-[12px] px-4 py-3 border border-border">
                      <div>
                        <span className="text-[12px] font-semibold text-primary mr-2">{opt.provider}</span>
                        <span className="text-[14px] text-charcoal">{opt.name}</span>
                        {opt.deliveryDays && <span className="text-[12px] text-warm-gray ml-2">({opt.deliveryDays})</span>}
                      </div>
                      <span className="text-[15px] font-bold text-charcoal">{opt.price.toLocaleString('ru-RU')} ₽</span>
                    </div>
                  ))}
                </div>
              )}

              {searched && !loading && options.length === 0 && (
                <p className="mt-4 text-warm-gray text-[14px] text-center">Не удалось рассчитать доставку. Проверьте название города.</p>
              )}

              {searched && !loading && points.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-[13px] font-semibold text-charcoal mb-3">Пункты выдачи ({points.length}):</h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {points.slice(0, 10).map((pt) => (
                      <div key={pt.code} className="bg-white rounded-[12px] px-4 py-3 border border-border">
                        <p className="text-[13px] font-medium text-charcoal">
                          <span className="text-primary font-semibold">{pt.provider}</span> — {pt.name}
                        </p>
                        <p className="text-[12px] text-warm-gray">{pt.address}</p>
                        {pt.workSchedule && <p className="text-[11px] text-warm-gray/60">{pt.workSchedule}</p>}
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
      <section className="py-16 md:py-24 bg-cream">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="Оплата" title="Способы оплаты" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { title: 'Банковская карта', desc: 'Visa, Mastercard, Мир — безопасная оплата онлайн' },
              { title: 'При получении', desc: 'Оплата наличными или картой в пункте выдачи' },
              { title: 'По счёту', desc: 'Для юридических лиц — оплата по реквизитам' },
            ].map((m, i) => (
              <AnimatedReveal key={m.title} delay={i * 0.1}>
                <div className="bg-white rounded-[20px] p-6 text-center shadow-card">
                  <h4 className="text-[15px] font-semibold text-charcoal mb-2">{m.title}</h4>
                  <p className="text-warm-gray text-[13px]">{m.desc}</p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading label="FAQ" title="Частые вопросы" />
          <div className="space-y-3">
            {faq.map((item, i) => (
              <AnimatedReveal key={i} delay={i * 0.05}>
                <div className="bg-cream rounded-[20px] overflow-hidden">
                  <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full px-6 py-5 text-left flex items-center justify-between">
                    <span className="text-[15px] font-semibold text-charcoal pr-4">{item.q}</span>
                    <motion.svg animate={{ rotate: openFaq === i ? 180 : 0 }} transition={{ duration: 0.2 }} className="w-4 h-4 text-warm-gray/40 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
                    </motion.svg>
                  </button>
                  <AnimatePresence>
                    {openFaq === i && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        <p className="px-6 pb-5 text-warm-gray text-[14px] leading-relaxed">{item.a}</p>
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
