import { AnimatedReveal } from '../shared/AnimatedReveal';

interface Props {
  label?: string;
  title: string;
  description?: string;
  centered?: boolean;
  light?: boolean;
}

export function SectionHeading({ label, title, description, centered = true, light = false }: Props) {
  return (
    <AnimatedReveal className={`mb-16 md:mb-24 ${centered ? 'text-center' : ''}`}>
      {label && (
        <span className={`inline-block text-[11px] font-body font-semibold tracking-[0.25em] uppercase mb-5 ${light ? 'text-accent-light' : 'text-accent'}`}>
          {label}
        </span>
      )}
      <h2 className={`font-heading text-3xl md:text-4xl lg:text-5xl font-normal leading-[1.1] ${light ? 'text-white' : 'text-charcoal'}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-5 text-base leading-relaxed max-w-2xl ${centered ? 'mx-auto' : ''} ${light ? 'text-white/45' : 'text-warm-gray'}`}>
          {description}
        </p>
      )}
    </AnimatedReveal>
  );
}
