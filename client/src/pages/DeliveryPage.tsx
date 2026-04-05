import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';

const deliveryMethods = [
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
    ),
    title: 'Курьерская доставка',
    description: 'По Москве и Московской области. Доставка в день заказа при оформлении до 14:00.',
    price: 'от 300 ₽',
  },
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    ),
    title: 'Почта России',
    description: 'Доставка по всей России. Срок доставки 5-14 дней в зависимости от региона.',
    price: 'от 250 ₽',
  },
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    ),
    title: 'Пункты выдачи',
    description: 'СДЭК, Boxberry, Ozon — более 50 000 пунктов по всей России.',
    price: 'от 200 ₽',
  },
];

const paymentMethods = [
  { title: 'Банковская карта', description: 'Visa, Mastercard, Мир — безопасная оплата онлайн' },
  { title: 'Наложенный платёж', description: 'Оплата при получении на почте или в пункте выдачи' },
  { title: 'Перевод на счёт', description: 'Для юридических лиц — оплата по счёту' },
];

const faq = [
  { q: 'Какие сроки доставки по Москве?', a: 'Доставка по Москве осуществляется в день заказа при оформлении до 14:00, или на следующий рабочий день.' },
  { q: 'Можно ли вернуть товар?', a: 'Да, возврат возможен в течение 14 дней с момента получения при сохранении товарного вида и упаковки.' },
  { q: 'Есть ли бесплатная доставка?', a: 'Бесплатная доставка по Москве при заказе от 5000 ₽. По России — при заказе от 7000 ₽.' },
  { q: 'Как отследить заказ?', a: 'После отправки вы получите трек-номер на email или по SMS. Отслеживание доступно на сайте транспортной компании.' },
];

export function DeliveryPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <main className="min-h-screen">
      {/* Page hero */}
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">
            Доставка и оплата
          </span>
          <h1 className="text-3xl md:text-4xl font-semibold text-white">
            Доставка и оплата
          </h1>
          <p className="text-white/50 text-base mt-4 max-w-xl mx-auto">
            Бесплатная доставка при заказе от 5000 ₽
          </p>
        </div>
      </section>

      {/* Delivery methods */}
      <section className="py-24 md:py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-cream/60 via-offwhite to-offwhite" />

        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {deliveryMethods.map((method) => (
              <motion.div
                key={method.title}
                variants={staggerItem}
                whileHover={{ y: -4 }}
                className="card-luxury rounded-3xl p-10 text-center group"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-forest/10 to-forest/5 flex items-center justify-center mx-auto mb-8 group-hover:from-gold/15 group-hover:to-gold/5 transition-all duration-500">
                  <svg className="w-7 h-7 text-forest group-hover:text-gold transition-colors duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {method.icon}
                  </svg>
                </div>
                <h3 className="font-heading text-xl font-bold text-charcoal mb-3">{method.title}</h3>
                <p className="text-warm-gray text-[15px] leading-relaxed mb-6">{method.description}</p>
                <span className="inline-block text-gold font-heading font-bold text-lg">{method.price}</span>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Payment */}
      <section className="py-24 md:py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sage/20 via-cream/30 to-offwhite" />

        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          <SectionHeading label="Оплата" title="Способы оплаты" />
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {paymentMethods.map((method) => (
              <motion.div
                key={method.title}
                variants={staggerItem}
                className="card-luxury rounded-3xl p-10 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold/15 to-gold/5 flex items-center justify-center mx-auto mb-6">
                  <svg className="w-5 h-5 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="font-heading text-lg font-bold text-charcoal mb-3">{method.title}</h4>
                <p className="text-warm-gray text-sm leading-relaxed">{method.description}</p>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 md:py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-offwhite to-cream/30" />

        <div className="max-w-3xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          <SectionHeading label="FAQ" title="Частые вопросы" />
          <div className="space-y-4">
            {faq.map((item, i) => (
              <AnimatedReveal key={i} delay={i * 0.05}>
                <div className="card-luxury rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full px-8 py-6 text-left flex items-center justify-between group"
                  >
                    <span className="font-heading font-bold text-charcoal group-hover:text-forest transition-colors pr-4">
                      {item.q}
                    </span>
                    <motion.svg
                      animate={{ rotate: openFaq === i ? 180 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="w-4 h-4 text-warm-gray/40 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
                    </motion.svg>
                  </button>
                  <AnimatePresence>
                    {openFaq === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <p className="px-8 pb-6 text-warm-gray text-[15px] leading-relaxed">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </AnimatedReveal>
            ))}
          </div>

          {/* Free delivery note */}
          <AnimatedReveal delay={0.2}>
            <div className="mt-16 text-center card-luxury rounded-3xl p-10 bg-gradient-to-br from-gold/5 to-transparent">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold/15 to-gold/5 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
              </div>
              <h4 className="font-heading text-xl font-bold text-charcoal mb-2">Бесплатная доставка</h4>
              <p className="text-warm-gray text-sm">
                По Москве от 5 000 ₽ &bull; По России от 7 000 ₽
              </p>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </main>
  );
}
