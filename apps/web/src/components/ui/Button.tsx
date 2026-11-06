import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'cta' | 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  className,
  disabled,
  ...props
}) => {
  const sizeStyles = {
    sm: 'px-2.5 py-1.5 text-xs rounded-md gap-1.5',
    md: 'px-3.5 py-2 text-sm rounded-md gap-2 font-medium',
    lg: 'px-4.5 py-2.5 text-base rounded-lg gap-2.5 font-medium',
  };

  // As defined in DESIGN.md #6:
  // - Primary button (main action, once per screen): --cta background, --cta-fg text, 1px --cta-border, hover --cta-hover.
  // - Secondary button: --primary background, --primary-fg text.
  // - Quiet button: transparent, --text text, --border-strong outline.
  const variantStyles = {
    cta: 'bg-[var(--cta)] text-[var(--cta-fg)] border border-[var(--cta-border)] hover:bg-[var(--cta-hover)] font-semibold shadow-1 disabled:opacity-50',
    primary:
      'bg-[var(--primary)] text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] border border-transparent font-medium shadow-1 disabled:opacity-50',
    secondary:
      'bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] shadow-1 font-medium',
    outline:
      'bg-transparent hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-strong)] font-medium',
    destructive:
      'bg-[var(--danger)] hover:opacity-90 text-white shadow-1 border border-transparent disabled:opacity-50 font-medium',
    ghost:
      'bg-transparent hover:bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)] border-transparent font-medium',
  };

  return (
    <motion.button
      whileHover={disabled || isLoading ? undefined : { y: -0.5 }}
      whileTap={disabled || isLoading ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1',
        sizeStyles[size],
        variantStyles[variant],
        disabled && 'opacity-60 cursor-not-allowed',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      <span>{children}</span>
    </motion.button>
  );
};
