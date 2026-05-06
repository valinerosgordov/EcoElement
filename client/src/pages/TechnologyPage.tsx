import { motion } from 'framer-motion';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';
import { Check, Certificate, TestTube } from '../components/shared/Icons';

const techSteps = [
  {
    step: '01',
    title: 'Хитозановая основа',
    description: 'Хитозан — биосовместимый полимер, получаемый из панцирей ракообразных. Обладает уникальными сорбционными, антибактериальными и регенерирующими свойствами. Наши формулы используют высокоочищенный хитозан фармацевтического класса.',
  },
  {
    step: '02',
    title: 'Трансдермальная доставка',
    description: 'Запатентованная система доставки активных веществ через кожный барьер. В отличие от традиционных средств, наши формулы проникают в глубокие слои тканей, обеспечивая точное воздействие на клеточном уровне.',
  },
  {
    step: '03',
    title: 'Научная валидация',
    description: 'Все формулы разработаны совместно с учёными Сибирского отделения РАН. Эффективность и безопасность подтверждены клиническими исследованиями. Продукция сертифицирована и соответствует стандартам качества.',
  },
];

const advantages = [
  { title: 'В несколько раз эффективнее', description: 'Трансдермальная доставка обеспечивает биодоступность, недостижимую для стандартных препаратов' },
  { title: 'Без побочных эффектов', description: 'Только натуральные ингредиенты, безопасные для длительного применения' },
  { title: 'Подходит всем возрастам', description: 'От детей до пожилых людей — формулы адаптированы для всей семьи' },
  { title: 'Быстрый результат', description: 'Видимый эффект уже после первого курса применения' },
];

export function TechnologyPage() {
  return (
    <main className="min-h-screen bg-bg">
      {/* Page hero · light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              Наука и технологии
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            Технология EcoElement
          </h1>
          <p className="text-muted text-[16px] mt-5 max-w-xl leading-relaxed">
            Хитозан + трансдермальная доставка = максимальная эффективность.
          </p>
        </div>
      </section>

      {/* Technology steps · large editorial blocks */}
      <section className="py-16 md:py-24">
        <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-12">
          <div>
            {techSteps.map((item, i) => (
              <AnimatedReveal key={item.step} delay={i * 0.08}>
                <div className="grid grid-cols-12 gap-6 md:gap-10 items-start py-12 border-b border-line last:border-0">
                  <div className="col-span-12 md:col-span-3 flex md:flex-col items-center md:items-start gap-3">
                    <span className="font-display text-[64px] md:text-[88px] font-semibold text-mint-deep leading-none tabular-nums">
                      {item.step}
                    </span>
                    <span className="hidden md:block h-px w-16 bg-line-strong mt-3" />
                  </div>
                  <div className="col-span-12 md:col-span-9">
                    <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-4 tracking-tight">{item.title}</h3>
                    <p className="text-muted text-[15px] leading-[1.75] max-w-2xl">{item.description}</p>
                  </div>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Advantages */}
      <section className="py-16 md:py-24 bg-surface-soft border-y border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading
            label="Преимущества"
            title="Почему наши формулы работают"
          />

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
            {advantages.map((adv) => (
              <motion.div
                key={adv.title}
                variants={staggerItem}
                className="bg-surface border border-line rounded-2xl p-8 transition-colors hover:border-line-strong"
              >
                <div className="w-10 h-10 rounded-md border border-line-strong flex items-center justify-center mb-5 text-mint-deep">
                  <Check size={18} />
                </div>
                <h4 className="font-display text-[18px] font-semibold text-ink mb-2">{adv.title}</h4>
                <p className="text-muted text-[14px] leading-relaxed">{adv.description}</p>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* For doctors · dark mint accent block */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading
            label="Для специалистов"
            title="Информация для врачей"
            description="Научная база и клинические данные для медицинских специалистов"
          />

          <AnimatedReveal>
            <div className="relative bg-mint-darker rounded-2xl p-10 md:p-16 overflow-hidden">
              {/* Hairline orbits decoration */}
              <svg
                viewBox="0 0 800 400"
                preserveAspectRatio="xMaxYMin slice"
                className="absolute inset-0 w-full h-full text-white pointer-events-none"
                aria-hidden="true"
              >
                <g fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.10">
                  <circle cx="720" cy="60" r="220" />
                  <circle cx="720" cy="60" r="160" />
                  <circle cx="720" cy="60" r="100" />
                  <circle cx="720" cy="60" r="50" />
                </g>
              </svg>

              <div className="relative grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
                <div>
                  <div className="w-12 h-12 rounded-md border border-white/20 flex items-center justify-center mb-6 text-white">
                    <TestTube size={22} />
                  </div>
                  <h3 className="font-display text-xl md:text-2xl font-semibold text-white mb-4">Клинические исследования</h3>
                  <p className="text-white/70 leading-relaxed text-[15px]">
                    Все продукты прошли клинические испытания на базе научных институтов СО РАН. Результаты опубликованы в рецензируемых научных журналах. Мы предоставляем полную документацию по запросу.
                  </p>
                </div>
                <div>
                  <div className="w-12 h-12 rounded-md border border-white/20 flex items-center justify-center mb-6 text-white">
                    <Certificate size={22} />
                  </div>
                  <h3 className="font-display text-xl md:text-2xl font-semibold text-white mb-4">Сертификация</h3>
                  <p className="text-white/70 leading-relaxed text-[15px]">
                    Продукция сертифицирована в соответствии с требованиями Технического регламента Таможенного союза. Все сертификаты доступны для ознакомления. Для получения документации свяжитесь с нами.
                  </p>
                </div>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </main>
  );
}
