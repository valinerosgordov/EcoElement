import { AnimatedReveal } from '../shared/AnimatedReveal';

export function AboutSection() {
  return (
    <section className="py-16 md:py-24 bg-cream">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <AnimatedReveal>
            <img
              src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&h=500&fit=crop&q=80"
              alt="Лаборатория EcoElement"
              className="w-full rounded-[20px] object-cover shadow-card"
              style={{ aspectRatio: '6/5' }}
              loading="lazy"
            />
          </AnimatedReveal>

          <AnimatedReveal delay={0.15}>
            <span className="inline-block text-[12px] font-semibold tracking-wide uppercase mb-3 px-3 py-1 rounded-full bg-primary/8 text-primary">
              О компании
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-charcoal leading-tight mb-5">
              Препараты, которых раньше не&nbsp;существовало
            </h2>
            <p className="text-warm-gray text-[15px] leading-relaxed mb-4">
              EcoElement — фармацевтическая компания из Новосибирска. Мы разрабатываем
              препараты на основе хитозана — биосовместимого полимера с уникальными
              сорбционными свойствами.
            </p>
            <p className="text-warm-gray text-[15px] leading-relaxed mb-8">
              Запатентованная трансдермальная система доставки позволяет активным веществам
              работать непосредственно в тканях.
            </p>

            <div className="grid grid-cols-3 gap-4">
              {[
                { val: '10+', sub: 'лет R&D' },
                { val: '4', sub: 'продукта' },
                { val: 'СО РАН', sub: 'партнёр' },
              ].map((s) => (
                <div key={s.sub} className="bg-white rounded-2xl p-4 text-center shadow-card">
                  <p className="text-xl font-bold text-primary">{s.val}</p>
                  <p className="text-[12px] text-warm-gray mt-1">{s.sub}</p>
                </div>
              ))}
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
