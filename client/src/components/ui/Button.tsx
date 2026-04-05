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
  primary: 'bg-charcoal text-white hover:bg-primary-light',
  secondary: 'bg-accent text-white hover:bg-accent-dark',
  outline: 'border border-charcoal/20 text-charcoal hover:bg-charcoal hover:text-white hover:border-charcoal',
  ghost: 'text-charcoal hover:bg-charcoal/5',
};

const sizes = {
  sm: 'px-5 py-2.5 text-xs tracking-wide',
  md: 'px-7 py-3 text-sm tracking-wide',
  lg: 'px-9 py-3.5 text-sm tracking-wide',
};

export function Button({ variant = 'primary', size = 'md', children, className = '', onClick, type, disabled }: Props) {
  return (
    <motion.button
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      className={`inline-flex items-center justify-center rounded-full font-body font-medium uppercase transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
}
