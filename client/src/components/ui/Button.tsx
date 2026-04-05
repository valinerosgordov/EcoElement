import { motion } from 'framer-motion';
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
  primary: 'bg-accent text-white hover:bg-accent-dark',
  secondary: 'bg-charcoal text-white hover:bg-primary',
  outline: 'border border-charcoal/15 text-charcoal hover:bg-charcoal hover:text-white',
  ghost: 'text-charcoal hover:bg-charcoal/5',
};

const sizes = {
  sm: 'px-4 py-2 text-[13px]',
  md: 'px-5 py-2.5 text-[14px]',
  lg: 'px-7 py-3 text-[14px]',
};

export function Button({ variant = 'primary', size = 'md', children, className = '', onClick, type, disabled }: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={`inline-flex items-center justify-center rounded-lg font-body font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
}
