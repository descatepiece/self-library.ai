import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost';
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

  const variantStyles = {
    primary:
      'bg-accent hover:bg-accent-hover text-[var(--app-primary-btn-ink,#ffffff)] shadow-subtle border border-accent-border/30 disabled:opacity-50 font-medium',
    secondary:
      'bg-app-surface hover:bg-app-surface-muted text-app-ink border border-app-border shadow-subtle',
    outline:
      'bg-transparent hover:bg-accent-light text-accent border border-accent/40 hover:border-accent',
    destructive:
      'bg-study-error hover:bg-red-700 text-white shadow-subtle border border-red-800/20 disabled:bg-red-300',
    ghost:
      'bg-transparent hover:bg-app-surface-muted text-app-ink-secondary hover:text-app-ink border-transparent',
  };

  return (
    <motion.button
      whileHover={disabled || isLoading ? undefined : { y: -0.5 }}
      whileTap={disabled || isLoading ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1',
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

