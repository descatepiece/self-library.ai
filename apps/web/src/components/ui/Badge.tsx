import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'neutral' | 'accent' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  title?: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  title,
  className,
}) => {
  const variantStyles = {
    neutral: 'bg-app-surface-muted text-app-ink-secondary border-app-border',
    accent: 'bg-accent-light text-accent border-accent-border',
    success: 'bg-study-success-bg text-study-success border-study-success-border',
    warning: 'bg-study-warning-bg text-study-warning border-study-warning-border',
    error: 'bg-study-error-bg text-study-error border-study-error-border',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[11px] font-medium rounded',
    md: 'px-2.5 py-0.5 text-xs font-medium rounded-md',
  };

  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 border select-none leading-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
