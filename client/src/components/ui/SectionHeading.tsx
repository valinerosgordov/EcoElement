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
    <AnimatedReveal className={`mb-12 md:mb-16 ${centered ? 'text-center' : ''}`}>
      {label && (
        <p className={`text-[13px] font-medium tracking-wide mb-3 ${light ? 'text-accent-light' : 'text-accent'}`}>
          {label}
        </p>
      )}
      <h2 className={`font-heading text-2xl md:text-3xl lg:text-4xl font-bold leading-tight ${light ? 'text-white' : 'text-charcoal'}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-4 text-[15px] leading-relaxed max-w-xl ${centered ? 'mx-auto' : ''} ${light ? 'text-white/45' : 'text-warm-gray'}`}>
          {description}
        </p>
      )}
    </AnimatedReveal>
  );
}
