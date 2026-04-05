import { useEffect, useRef, useState } from 'react';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { StaggerContainer, staggerItem } from '../shared/StaggerContainer';
import { motion } from 'framer-motion';

const stats = [
  {
    value: 10,
    suffix: '+',
    label: 'Лет исследований',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
  },
  {
    value: 100,
    suffix: '%',
    label: 'Натуральный состав',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    value: 0,
    suffix: '',
    label: 'Побочных эффектов',
    displayValue: '0',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
];

function CountUp({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const duration = 2000;
          const steps = 60;
          const increment = target / steps;
          let current = 0;
          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              setCount(target);
              clearInterval(timer);
            } else {
              setCount(Math.floor(current));
            }
          }, duration / steps);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return <span ref={ref}>{count}{suffix}</span>;
}

export function AboutSection() {
  return (
    <section className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="О компании"
          title="Наука на страже здоровья"
          description="Создано талантливыми биохимиками и биофизиками. Безопасность подтверждена Российской академией наук."
        />

        {/* Stats */}
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {stats.map((stat) => (
            <motion.div
              key={stat.label}
              variants={staggerItem}
              className="text-center p-8 rounded-xl bg-light-gray border border-border"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center mx-auto mb-5 text-primary">
                {stat.icon}
              </div>
              <div className="text-4xl font-bold text-primary mb-2">
                {stat.displayValue !== undefined ? stat.displayValue : <CountUp target={stat.value} suffix={stat.suffix} />}
              </div>
              <p className="text-warm-gray text-sm">{stat.label}</p>
            </motion.div>
          ))}
        </StaggerContainer>

        {/* Mission */}
        <AnimatedReveal>
          <div className="relative rounded-2xl overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=1400&h=500&fit=crop&q=80"
              alt="Лаборатория"
              className="w-full h-64 md:h-80 object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-primary/80" />
            <div className="absolute inset-0 flex items-center justify-center p-8 md:p-16">
              <blockquote className="text-center max-w-3xl">
                <p className="font-accent text-xl md:text-2xl lg:text-3xl text-white/90 italic leading-relaxed">
                  Наша миссия — сделать передовые биотехнологии доступными каждому,
                  создавая препараты, которые работают на клеточном уровне
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <span className="h-px w-8 bg-white/20" />
                  <span className="text-white/40 text-xs tracking-widest uppercase">EcoElement</span>
                  <span className="h-px w-8 bg-white/20" />
                </div>
              </blockquote>
            </div>
          </div>
        </AnimatedReveal>
      </div>
    </section>
  );
}
