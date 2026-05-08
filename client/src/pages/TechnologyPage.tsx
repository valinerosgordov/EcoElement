import { motion } from 'framer-motion';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';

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
  { title: 'В несколько раз эффективнее', description: 'Трансдермальная доставка обеспечивает биодоступность, недостижимую для стандартных продуктов' },
  { title: 'Без побочных эффектов', description: 'Только натуральные ингредиенты, безопасные для длительного применения' },
  { title: 'Подходит всем возрастам', description: 'От детей до пожилых людей — формулы адаптированы для всей семьи' },
  { title: 'Быстрый результат', description: 'Видимый эффект уже после первого курса применения' },
];

export function TechnologyPage() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">
            Наука и технологии
          </span>
          <h1 className="text-3xl md:text-4xl font-semibold text-white">
            Технология EcoElement
          </h1>
          <p className="text-white/50 text-base mt-4 max-w-xl mx-auto">
            Хитозан + трансдермальная доставка = максимальная эффективность
          </p>
        </div>
      </section>

      {/* Technology steps */}
      <section className="py-28 md:py-36 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-cream/40 via-offwhite to-offwhite" />
        <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          <div>
          <div className="grid md:grid-cols-3 gap-6">
            {techSteps.map((item, i) => (
              <AnimatedReveal key={item.step} delay={i * 0.12}>
                <div
                  style={{
                    padding: 'clamp(20px,4vw,36px) clamp(16px,3.5vw,32px)',
                    border: '1px solid rgba(44,62,80,0.10)',
                    borderRadius: 'clamp(24px,4vw,52px)',
                    background: 'rgba(255,255,255,0.45)',
                    backdropFilter: 'blur(12px)',
                    position: 'relative',
                    overflow: 'hidden',
                    height: '100%',
                  }}
                >
                  {/* Ghost step number — desktop only */}
                  <div
                    aria-hidden="true"
                    className="hidden lg:block"
                    style={{
                      position: 'absolute',
                      top: -16,
                      right: -8,
                      fontSize: 120,
                      fontWeight: 900,
                      lineHeight: 1,
                      opacity: 0.035,
                      userSelect: 'none',
                      fontFamily: "'Space Grotesk', sans-serif",
                      color: '#2C3E50',
                      transition: 'opacity 0.3s',
                    }}
                  >
                    {item.step}
                  </div>
                  {/* Step number pill */}
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      background: '#C8171C',
                      borderRadius: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: 18,
                      color: '#fff',
                      marginBottom: 20,
                      fontFamily: "'Space Grotesk', sans-serif",
                    }}
                  >
                    {item.step}
                  </div>
                  <h3
                    className="font-display"
                    style={{ fontSize: 22, fontWeight: 500, marginBottom: 12, letterSpacing: '-0.02em' }}
                  >
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 13, opacity: 0.48, lineHeight: 1.72, fontWeight: 300 }}>
                    {item.description}
                  </p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
</div>
          </div>
        </section>

      {/* Advantages */}
      <section className="py-28 md:py-36 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sage/20 via-cream/40 to-offwhite" />
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-gold/5 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          <SectionHeading
            label="Преимущества"
            title="Почему наши формулы работают"
          />

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {advantages.map((adv) => (
              <motion.div
                key={adv.title}
                variants={staggerItem}
                className="card-luxury rounded-3xl p-10 group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold/15 to-gold/5 flex items-center justify-center mb-6">
                  <svg className="w-5 h-5 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="font-heading text-xl font-bold text-charcoal mb-3">{adv.title}</h4>
                <p className="text-warm-gray text-[15px] leading-relaxed">{adv.description}</p>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* For doctors */}
      <section className="py-28 md:py-36">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading
            label="Для специалистов"
            title="Информация для врачей"
            description="Научная база и клинические данные для медицинских специалистов"
          />

          <AnimatedReveal>
            <div className="relative rounded-3xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-deep-green via-forest-dark to-forest" />
              <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIiB4PSIwIiB5PSIwIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii43NSIgc3RpdGNoVGlsZXM9InN0aXRjaCIgdHlwZT0iZnJhY3RhbE5vaXNlIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbHRlcj0idXJsKCNhKSIgb3BhY2l0eT0iMSIvPjwvc3ZnPg==')]" />

              <div className="relative p-10 md:p-16">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                      <svg className="w-6 h-6 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="font-heading text-xl font-bold text-white mb-4">Клинические исследования</h3>
                    <p className="text-sage/60 leading-relaxed text-[15px]">
                      Все продукты прошли клинические испытания на базе научных институтов СО РАН.
                      Результаты опубликованы в рецензируемых научных журналах. Мы предоставляем
                      полную документацию по запросу.
                    </p>
                  </div>
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                      <svg className="w-6 h-6 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h3 className="font-heading text-xl font-bold text-white mb-4">Сертификация</h3>
                    <p className="text-sage/60 leading-relaxed text-[15px]">
                      Продукция сертифицирована в соответствии с требованиями Технического
                      регламента Таможенного союза. Все сертификаты доступны для ознакомления.
                      Для получения документации свяжитесь с нами.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </main>
  );
}
