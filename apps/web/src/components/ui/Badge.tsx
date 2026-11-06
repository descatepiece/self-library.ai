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
    neutral: 'bg-[var(--surface-2)] text-[var(--text-soft)] border-[var(--border)]',
    accent: 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border-strong)]',
    success: 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30',
    warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/30',
    error: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/30',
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
