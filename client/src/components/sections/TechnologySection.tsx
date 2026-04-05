import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

const features = [
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
    title: 'Хитозановая основа',
    description: 'Биосовместимый полимер природного происхождения с уникальными сорбционными свойствами.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Трансдермальная доставка',
    description: 'Активные вещества проникают через кожный барьер, обеспечивая максимальную эффективность.',
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: 'Безопасность РАН',
    description: 'Безопасность и эффективность подтверждены исследованиями Российской академии наук.',
  },
];

export function TechnologySection() {
  return (
    <section className="py-20 md:py-28 bg-light-gray">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Технология"
          title="Наука в каждой формуле"
          description="Уникальная комбинация хитозана и трансдермальной системы доставки"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {features.map((feature, i) => (
            <AnimatedReveal key={feature.title} delay={i * 0.1}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="bg-white p-8 rounded-xl border border-border hover:border-border-dark hover:shadow-hover transition-all text-center"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mx-auto mb-6 text-primary">
                  {feature.icon}
                </div>
                <h3 className="text-base font-semibold text-charcoal mb-3">{feature.title}</h3>
                <p className="text-warm-gray text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            </AnimatedReveal>
          ))}
        </div>

        {/* Lab banner */}
        <AnimatedReveal>
          <div className="relative rounded-2xl overflow-hidden mb-12">
            <img
              src="https://images.unsplash.com/photo-1579165466949-3180a3d056d5?w=1200&h=400&fit=crop&q=80"
              alt="Научная лаборатория"
              className="w-full h-56 md:h-72 object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/80 via-primary/50 to-transparent" />
            <div className="absolute bottom-6 left-6 md:left-10">
              <p className="text-white/50 text-xs tracking-widest uppercase mb-1">Подтверждено</p>
              <p className="text-white font-semibold text-lg">Сибирское отделение РАН</p>
            </div>
          </div>
        </AnimatedReveal>

        <div className="text-center">
          <Link to="/technology">
            <Button variant="outline" size="lg">Подробнее о технологии</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
