import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

const steps = [
  { title: 'Хитозановая основа', text: 'Биосовместимый полимер из панцирей ракообразных. Сорбирует токсины, стимулирует регенерацию тканей.' },
  { title: 'Трансдермальная доставка', text: 'Активные вещества проникают через кожный барьер напрямую в ткани — без потерь при переваривании.' },
  { title: 'Научная валидация', text: 'Формулы разработаны и протестированы совместно с учёными Сибирского отделения РАН.' },
];

export function TechnologySection() {
  return (
    <section className="py-16 md:py-24 bg-light-gray">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Технология"
          title="Как работают наши формулы"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-border rounded-lg overflow-hidden mb-14">
          {steps.map((step, i) => (
            <AnimatedReveal key={step.title} delay={i * 0.1}>
              <div className="bg-white p-8 h-full">
                <span className="text-5xl font-bold text-primary/8">0{i + 1}</span>
                <h3 className="text-base font-semibold text-charcoal mt-3 mb-2">{step.title}</h3>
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
