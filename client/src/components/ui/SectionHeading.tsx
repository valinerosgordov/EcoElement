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
        <div className={`flex items-center gap-3 mb-4 ${centered ? 'justify-center' : ''}`}>
          <span
            className={`text-[11px] font-medium tracking-[0.18em] uppercase ${
              light ? 'text-white/70' : 'text-mint-deep'
            }`}
          >
            {label}
          </span>
          <span
            aria-hidden="true"
            className={`h-px w-10 ${light ? 'bg-white/20' : 'bg-line-strong'}`}
          />
        </div>
      )}
      <h2
        className={`font-display text-3xl md:text-4xl lg:text-5xl font-bold leading-[1.05] tracking-tight ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-[15px] leading-relaxed max-w-2xl ${centered ? 'mx-auto' : ''} ${
            light ? 'text-white/65' : 'text-muted'
          }`}
        >
          {description}
        </p>
      )}
    </AnimatedReveal>
  );
}
