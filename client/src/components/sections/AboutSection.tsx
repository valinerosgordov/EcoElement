import { AnimatedReveal } from '../shared/AnimatedReveal';

export function AboutSection() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <AnimatedReveal>
            <p className="text-accent text-[12px] font-semibold tracking-[0.15em] uppercase mb-3">О компании</p>
            <h2 className="text-2xl md:text-3xl font-bold text-charcoal leading-tight mb-5">
              Создаём препараты, которых раньше не&nbsp;существовало
            </h2>
            <p className="text-warm-gray text-[15px] leading-relaxed mb-4">
              EcoElement — фармацевтическая компания из Новосибирска, основанная группой
              биохимиков и биофизиков. Мы разрабатываем препараты на основе хитозана —
              биосовместимого полимера с уникальными сорбционными свойствами.
            </p>
            <p className="text-warm-gray text-[15px] leading-relaxed mb-8">
              Наша запатентованная трансдермальная система доставки позволяет активным
              веществам проникать через кожный барьер и работать непосредственно
              в тканях.
            </p>

            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-4xl font-bold text-primary">10+</p>
                <p className="text-[13px] text-warm-gray mt-1">лет разработок</p>
              </div>
              <div>
                <p className="text-4xl font-bold text-primary">4</p>
                <p className="text-[13px] text-warm-gray mt-1">продукта</p>
              </div>
              <div>
                <p className="text-xl font-bold text-primary mt-2">СО РАН</p>
                <p className="text-[13px] text-warm-gray mt-1">научный партнёр</p>
              </div>
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15}>
            <div className="border-l-2 border-accent pl-6 mb-8">
              <blockquote className="text-charcoal text-lg leading-relaxed">
                «Наша цель — сделать передовые биотехнологии доступными. Каждый препарат — это
                годы исследований, сжатые в одну формулу»
              </blockquote>
              <p className="text-warm-gray text-[13px] mt-4">Научная команда EcoElement</p>
            </div>

            <div className="bg-light-gray rounded-lg p-6">
              <h3 className="text-[14px] font-semibold text-charcoal mb-3">Сертификация</h3>
              <div className="grid grid-cols-2 gap-3">
                {['Сертификат GMP', 'Стандарт ISO', 'Заключение СО РАН', 'ТР ТС соответствие'].map((cert) => (
                  <div key={cert} className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-[13px] text-charcoal">{cert}</span>
                  </div>
                ))}
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
