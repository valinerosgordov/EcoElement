import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

const steps = [
  { num: '01', title: 'Хитозановая основа', text: 'Биосовместимый полимер из панцирей ракообразных. Сорбирует токсины, стимулирует регенерацию.', color: 'bg-primary/8 text-primary' },
  { num: '02', title: 'Трансдермальная доставка', text: 'Активные вещества проникают через кожный барьер в ткани — без потерь при переваривании.', color: 'bg-accent/10 text-accent-dark' },
  { num: '03', title: 'Научная валидация', text: 'Формулы разработаны и протестированы учёными Сибирского отделения Российской академии наук.', color: 'bg-success/8 text-success' },
];

export function TechnologySection() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading label="Технология" title="Как работают наши формулы" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {steps.map((step, i) => (
            <AnimatedReveal key={step.num} delay={i * 0.1}>
              <div className="bg-cream rounded-[20px] p-7 h-full">
                <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-[14px] font-bold mb-4 ${step.color}`}>
                  {step.num}
                </span>
                <h3 className="text-base font-semibold text-charcoal mb-2">{step.title}</h3>
                <p className="text-warm-gray text-[14px] leading-relaxed">{step.text}</p>
              </div>
            </AnimatedReveal>
          ))}
        </div>

        <div className="text-center">
          <Link to="/technology">
            <Button variant="outline" size="lg">Подробнее о технологии</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
