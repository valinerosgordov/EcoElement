import { AnimatedReveal } from '../shared/AnimatedReveal';

export function AboutSection() {
  return (
    <section className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Two-column asymmetric layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16 items-center mb-20">
          <div className="lg:col-span-2">
            <AnimatedReveal>
              <img
                src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&h=750&fit=crop&q=80"
                alt="Лаборатория EcoElement"
                className="w-full rounded-xl object-cover"
                style={{ aspectRatio: '4/5' }}
                loading="lazy"
              />
            </AnimatedReveal>
          </div>
          <div className="lg:col-span-3">
            <AnimatedReveal delay={0.1}>
              <p className="text-accent text-[13px] font-medium tracking-wide mb-3">О компании</p>
              <h2 className="font-heading text-2xl md:text-3xl font-bold text-charcoal leading-tight mb-6">
                Создаём препараты, которых раньше не&nbsp;существовало
              </h2>
              <p className="text-warm-gray text-[15px] leading-relaxed mb-6">
                EcoElement — фармацевтическая компания из Новосибирска, основанная группой
                биохимиков и биофизиков. Мы разрабатываем препараты на основе хитозана —
                биосовместимого полимера с уникальными сорбционными свойствами.
              </p>
              <p className="text-warm-gray text-[15px] leading-relaxed mb-8">
                Наша запатентованная трансдермальная система доставки позволяет активным
                веществам проникать через кожный барьер и работать непосредственно
                в тканях — без потерь эффективности.
              </p>

              <div className="grid grid-cols-3 gap-6">
                <div>
                  <p className="text-2xl font-heading font-bold text-primary">10+</p>
                  <p className="text-[12px] text-warm-gray mt-1">лет разработок</p>
                </div>
                <div>
                  <p className="text-2xl font-heading font-bold text-primary">4</p>
                  <p className="text-[12px] text-warm-gray mt-1">продукта в линейке</p>
                </div>
                <div>
                  <p className="text-2xl font-heading font-bold text-primary">СО РАН</p>
                  <p className="text-[12px] text-warm-gray mt-1">научный партнёр</p>
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </div>

        {/* Quote */}
        <AnimatedReveal>
          <div className="bg-primary rounded-xl p-10 md:p-14 text-center max-w-3xl mx-auto">
            <blockquote className="text-white/80 text-lg md:text-xl leading-relaxed font-heading">
              «Наша цель — сделать передовые биотехнологии доступными. Каждый препарат — это
              годы исследований, сжатые в одну формулу»
            </blockquote>
            <p className="text-white/30 text-[13px] mt-6">Команда EcoElement</p>
          </div>
        </AnimatedReveal>
      </div>
    </section>
  );
}
