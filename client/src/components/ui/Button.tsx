import type { ReactNode } from 'react';

interface Props {
  variant?: 'primary' | 'secondary' | 'dark' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  arrow?: boolean;
}

const variants = {
  // primary = red brand CTA; secondary = interactive blue; dark = navy pill (ex-primary)
  primary: 'bg-accent text-white border border-accent hover:bg-accent-deep hover:border-accent-deep',
  secondary: 'bg-mint-deep text-white border border-mint-deep hover:bg-mint-darker hover:border-mint-darker',
  dark: 'bg-ink text-white border border-ink hover:bg-mint-darker hover:border-mint-darker',
  outline: 'bg-transparent text-ink border border-line-strongest hover:border-ink hover:bg-ink/5',
  ghost: 'bg-transparent text-ink border border-transparent hover:bg-ink/5',
};

const sizes = {
  sm: 'px-4 py-1.5 text-[12px]',
  md: 'px-5 py-2 text-[13px]',
  lg: 'px-6 py-3 text-[14px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  onClick,
  type,
  disabled,
  arrow = false,
}: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
      {arrow && <span aria-hidden="true" className="text-[1.1em] -mt-px">↗</span>}
    </button>
  );
}
