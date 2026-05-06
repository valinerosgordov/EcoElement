import type { SVGProps, ReactNode } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const baseProps = {
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function Icon({ size = 24, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} {...baseProps} {...props}>
      {children}
    </svg>
  );
}

export const Microscope = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 19h12" />
    <path d="M9 19a4 4 0 0 1 4-4 4 4 0 0 1 4 4" />
    <path d="M13 12l-1.5-1L8 5l3-2 4 5.5z" opacity="0.7" />
    <circle cx="12" cy="9.5" r="2.2" />
    <path d="M11 19v2.5M13 19v2.5" opacity="0.5" />
  </Icon>
);

export const Leaf = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 19c0-7.5 5.5-13 14-13 0 9-6 14-13 14-0.5 0-1-0.3-1-1z" />
    <path d="M5.5 18.5c2-4 5-6.5 9-7.5" opacity="0.5" />
  </Icon>
);

export const Check = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12.5l4 4 11-11" />
  </Icon>
);

export const TestTube = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 3v13.5a3 3 0 0 0 6 0V3" />
    <path d="M8 3h8" />
    <path d="M9 12.5h6" opacity="0.5" />
    <circle cx="11" cy="14.5" r="0.6" fill="currentColor" stroke="none" opacity="0.6" />
    <circle cx="13" cy="13" r="0.6" fill="currentColor" stroke="none" opacity="0.6" />
  </Icon>
);

export const Shield = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4.5" opacity="0.6" />
  </Icon>
);

export const People = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="9" r="3" />
    <circle cx="17" cy="10" r="2.4" opacity="0.7" />
    <path d="M3 19.5a6 6 0 0 1 12 0" />
    <path d="M13.5 19.5a4.5 4.5 0 0 1 7.5 0" opacity="0.7" />
  </Icon>
);

export const Joint = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="9" r="2.5" />
    <circle cx="15" cy="15" r="2.5" />
    <path d="M9 11.5v3M11.5 9h3" opacity="0.7" />
    <path d="M5 5l2 2M19 19l-2-2M5 13l2-2M13 5l2 2" opacity="0.5" />
  </Icon>
);

export const Sparkle = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z" />
    <path d="M19 4l0.5 1.5L21 6l-1.5 0.5L19 8l-0.5-1.5L17 6l1.5-0.5z" opacity="0.5" />
  </Icon>
);

export const Molecule = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="6" cy="6.5" r="2" />
    <circle cx="18" cy="6.5" r="2" />
    <circle cx="12" cy="14" r="2.2" />
    <circle cx="6.5" cy="19.5" r="1.4" opacity="0.6" />
    <circle cx="17.5" cy="19.5" r="1.4" opacity="0.6" />
    <path d="M7.5 7.8l3 4.5M16.5 7.8l-3 4.5M11 15.5l-3.5 3M13 15.5l3.5 3" opacity="0.55" />
  </Icon>
);

export const Pill = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="9" width="18" height="6" rx="3" />
    <path d="M12 9v6" opacity="0.6" />
  </Icon>
);

export const Certificate = (p: IconProps) => (
  <Icon {...p}>
    <rect x="4" y="4" width="16" height="13" rx="1.5" />
    <path d="M8 9h8M8 12h6" opacity="0.55" />
    <circle cx="12" cy="17.5" r="2.5" />
    <path d="M10.5 19.5L9 22l3-1.5 3 1.5-1.5-2.5" opacity="0.7" />
  </Icon>
);

export const Drop = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />
    <path d="M9 14a3 3 0 0 0 3 3" opacity="0.5" />
  </Icon>
);
