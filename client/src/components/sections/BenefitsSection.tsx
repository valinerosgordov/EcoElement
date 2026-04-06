import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';

const benefits = [
  {
    id: 'detox',
    icon: '🧪',
    title: 'Детоксикация',
    short: 'Выводит токсины и тяжёлые металлы',
    detail: 'Хитозан связывает и выводит из организма токсины, тяжёлые металлы и продукты метаболизма. Без побочных эффектов — сорбент работает только в кишечнике, не влияя на полезную микрофлору.',
    color: 'from-primary/10 to-primary/5',
    accent: 'text-primary',
  },
  {
    id: 'joints',
    icon: '💪',
    title: 'Суставы и мышцы',
    short: 'Снимает боль и воспаление',
    detail: 'Трансдермальный гель-бальзам доставляет глюкозамин и хондроитин через кожу напрямую к суставу. Эффект ощущается через 15 минут — без нагрузки на ЖКТ.',
    color: 'from-accent/10 to-accent/5',
    accent: 'text-accent-dark',
  },
  {
    id: 'skin',
    icon: '✨',
    title: 'Кожа и красота',
    short: 'Глубокое питание на клеточном уровне',
    detail: 'Космецевтика с трансдермальной доставкой питает кожу изнутри. Коллаген, гиалуроновая кислота и коэнзим Q10 проникают в глубокие слои эпидермиса.',
    color: 'from-success/10 to-success/5',
    accent: 'text-success',
  },
  {
    id: 'immune',
    icon: '🛡️',
    title: 'Иммунитет',
    short: 'Укрепляет защитные силы организма',
    detail: 'Хитозан стимулирует выработку иммуноглобулинов и активирует макрофаги. Регулярный курс снижает частоту простудных заболеваний на 40%.',
    color: 'from-primary/10 to-primary/5',
    accent: 'text-primary',
  },
];

export function BenefitsSection() {
  const [active, setActive] = useState<string | null>(null);

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <AnimatedReveal className="text-center mb-12">
          <span className="inline-block text-[12px] font-semibold tracking-wide uppercase mb-3 px-3 py-1 rounded-full bg-primary/8 text-primary">
            Применение
          </span>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-charcoal">
            Решения для каждой задачи
          </h2>
        </AnimatedReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {benefits.map((b, i) => (
            <AnimatedReveal key={b.id} delay={i * 0.1}>
              <motion.div
                layout
                onClick={() => setActive(active === b.id ? null : b.id)}
                className={`bg-gradient-to-br ${b.color} rounded-[20px] p-6 cursor-pointer transition-colors border border-transparent hover:border-primary/10`}
              >
                <div className="flex items-start gap-4">
                  <span className="text-3xl">{b.icon}</span>
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold ${b.accent} mb-1`}>{b.title}</h3>
                    <p className="text-warm-gray text-[14px]">{b.short}</p>

                    <AnimatePresence>
                      {active === b.id && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="text-charcoal/80 text-[14px] leading-relaxed mt-3 overflow-hidden"
                        >
                          {b.detail}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                  <motion.svg
                    animate={{ rotate: active === b.id ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-5 h-5 text-warm-gray/40 shrink-0 mt-1"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </motion.svg>
                </div>
              </motion.div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
