import type { ReactNode } from 'react';

interface Props {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'bg-gradient-to-r from-accent to-accent-light text-white hover:opacity-90',
  outline: 'border border-primary/20 text-primary hover:bg-primary hover:text-white hover:border-primary',
  ghost: 'text-primary hover:bg-primary/5',
};

const sizes = {
  sm: 'px-5 py-2 text-[13px]',
  md: 'px-6 py-2.5 text-[14px]',
  lg: 'px-8 py-3 text-[15px]',
};

export function Button({ variant = 'primary', size = 'md', children, className = '', onClick, type, disabled }: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-[20px] font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
