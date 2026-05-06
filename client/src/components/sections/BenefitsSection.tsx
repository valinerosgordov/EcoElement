import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Molecule, Joint, Sparkle, Shield } from '../shared/Icons';

const benefits = [
  {
    id: 'detox',
    Icon: Molecule,
    title: 'Детоксикация',
    short: 'Выводит токсины и тяжёлые металлы',
    detail: 'Хитозан связывает и выводит из организма токсины, тяжёлые металлы и продукты метаболизма. Без побочных эффектов — сорбент работает только в кишечнике, не влияя на полезную микрофлору.',
  },
  {
    id: 'joints',
    Icon: Joint,
    title: 'Суставы и мышцы',
    short: 'Снимает боль и воспаление',
    detail: 'Трансдермальный гель-бальзам доставляет глюкозамин и хондроитин через кожу напрямую к суставу. Эффект ощущается через 15 минут — без нагрузки на ЖКТ.',
  },
  {
    id: 'skin',
    Icon: Sparkle,
    title: 'Кожа и красота',
    short: 'Глубокое питание на клеточном уровне',
    detail: 'Космецевтика с трансдермальной доставкой питает кожу изнутри. Коллаген, гиалуроновая кислота и коэнзим Q10 проникают в глубокие слои эпидермиса.',
  },
  {
    id: 'immune',
    Icon: Shield,
    title: 'Иммунитет',
    short: 'Укрепляет защитные силы организма',
    detail: 'Хитозан стимулирует выработку иммуноглобулинов и активирует макрофаги. Регулярный курс снижает частоту простудных заболеваний на 40%.',
  },
];

export function BenefitsSection() {
  const [active, setActive] = useState<string | null>(null);

  return (
    <section className="py-16 md:py-24 bg-bg">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <AnimatedReveal className="text-center mb-12">
          <span className="pill-outline">
            <span className="w-1 h-1 rounded-full bg-mint-deep" />
            Применение
          </span>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-ink leading-tight mt-6">
            Решения для каждой задачи
          </h2>
        </AnimatedReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {benefits.map(({ id, Icon, title, short, detail }, i) => (
            <AnimatedReveal key={id} delay={i * 0.08}>
              <motion.div
                layout
                onClick={() => setActive(active === id ? null : id)}
                className="group bg-surface border border-line rounded-2xl p-6 cursor-pointer transition-colors hover:border-line-strong"
              >
                <div className="flex items-start gap-5">
                  <div className="w-12 h-12 shrink-0 rounded-xl border border-line-strong flex items-center justify-center text-mint-deep transition-colors group-hover:bg-mint-deep group-hover:text-white group-hover:border-mint-deep">
                    <Icon size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-[17px] font-semibold text-ink mb-1">{title}</h3>
                    <p className="text-muted text-[14px]">{short}</p>

                    <AnimatePresence>
                      {active === id && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="text-ink/85 text-[14px] leading-relaxed mt-4 overflow-hidden"
                        >
                          {detail}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                  <motion.svg
                    animate={{ rotate: active === id ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-5 h-5 text-subtle shrink-0 mt-1"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.4} d="M19 9l-7 7-7-7" />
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
