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
    <AnimatedReveal className={`mb-10 md:mb-14 ${centered ? 'text-center' : ''}`}>
      {label && (
        <p className={`text-[12px] font-semibold tracking-[0.15em] uppercase mb-3 ${light ? 'text-accent-light' : 'text-accent'}`}>
          {label}
        </p>
      )}
      <h2 className={`text-2xl md:text-3xl lg:text-4xl font-bold leading-tight ${light ? 'text-white' : 'text-charcoal'}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-3 text-[15px] leading-relaxed max-w-2xl ${centered ? 'mx-auto' : ''} ${light ? 'text-white/65' : 'text-warm-gray'}`}>
          {description}
        </p>
      )}
    </AnimatedReveal>
  );
}
