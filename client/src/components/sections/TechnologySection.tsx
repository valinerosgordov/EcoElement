import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

const steps = [
  {
    num: '01',
    title: 'Хитозановая основа',
    text: 'Биосовместимый полимер из панцирей ракообразных. Сорбирует токсины, стимулирует регенерацию, полностью безопасен.',
  },
  {
    num: '02',
    title: 'Трансдермальная доставка',
    text: 'Активные вещества проникают через кожный барьер напрямую в ткани — без потерь при переваривании.',
  },
  {
    num: '03',
    title: 'Валидация СО РАН',
    text: 'Все формулы разработаны и протестированы совместно с учёными Сибирского отделения Российской академии наук.',
  },
];

export function TechnologySection() {
  return (
    <section className="py-20 md:py-28 bg-light-gray">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Технология"
          title="Как работают наши формулы"
        />

        {/* Steps — numbered, not icon-based */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {steps.map((step, i) => (
            <AnimatedReveal key={step.num} delay={i * 0.1}>
              <div className="bg-white rounded-xl p-8 border border-border h-full">
                <span className="text-accent text-[13px] font-bold">{step.num}</span>
                <h3 className="font-heading text-lg font-semibold text-charcoal mt-3 mb-3">{step.title}</h3>
                <p className="text-warm-gray text-[14px] leading-relaxed">{step.text}</p>
              </div>
            </AnimatedReveal>
          ))}
        </div>

        {/* Banner */}
        <AnimatedReveal>
          <div className="relative rounded-xl overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1579165466949-3180a3d056d5?w=1200&h=400&fit=crop&q=80"
              alt="Лаборатория"
              className="w-full h-52 md:h-64 object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/85 via-primary/60 to-transparent" />
            <div className="absolute bottom-6 left-6 md:left-10">
              <p className="text-white/50 text-[12px] mb-1">Подтверждено</p>
              <p className="text-white font-heading font-semibold text-lg">Сибирское отделение РАН</p>
            </div>
          </div>
        </AnimatedReveal>

        <div className="text-center mt-12">
          <Link to="/technology">
            <Button variant="outline" size="lg">Подробнее о технологии</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
