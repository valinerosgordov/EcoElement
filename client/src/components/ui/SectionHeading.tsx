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
        <span className={`inline-block text-[12px] font-semibold tracking-wide uppercase mb-3 px-3 py-1 rounded-full ${
          light ? 'bg-white/10 text-white/70' : 'bg-primary/8 text-primary'
        }`}>
          {label}
        </span>
      )}
      <h2 className={`text-2xl md:text-3xl lg:text-4xl font-bold leading-tight ${light ? 'text-white' : 'text-charcoal'}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-3 text-[15px] leading-relaxed max-w-2xl ${centered ? 'mx-auto' : ''} ${light ? 'text-white/60' : 'text-warm-gray'}`}>
          {description}
        </p>
      )}
    </AnimatedReveal>
  );
}
