import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

const steps = [
  {
    num: '01',
    title: 'Хитозановая основа',
    text: 'Биосовместимый полимер из панцирей ракообразных. Сорбирует токсины, стимулирует регенерацию.',
  },
  {
    num: '02',
    title: 'Трансдермальная доставка',
    text: 'Активные вещества проникают через кожный барьер в ткани — без потерь при переваривании.',
  },
  {
    num: '03',
    title: 'Научная валидация',
    text: 'Формулы разработаны и протестированы учёными Сибирского отделения Российской академии наук.',
  },
];

export function TechnologySection() {
  return (
    <section className="py-16 md:py-24 bg-bg">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading label="Технология" title="Как работают наши формулы" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
          {steps.map((step, i) => (
            <AnimatedReveal key={step.num} delay={i * 0.08}>
              <div className="relative bg-surface border border-line rounded-2xl p-7 h-full transition-colors hover:border-line-strong">
                <div className="flex items-baseline gap-3 mb-5">
                  <span className="font-display text-[42px] font-semibold text-mint-deep leading-none tabular-nums">
                    {step.num}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <h3 className="font-display text-[17px] font-semibold text-ink mb-2">{step.title}</h3>
                <p className="text-muted text-[14px] leading-relaxed">{step.text}</p>
              </div>
            </AnimatedReveal>
          ))}
        </div>

        <div className="text-center">
          <Link to="/technology">
            <Button variant="outline" size="lg" arrow>Подробнее о технологии</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
