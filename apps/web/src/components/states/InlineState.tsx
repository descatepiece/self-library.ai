import React from 'react';
import { StateVariant } from '../../lib/errors';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';

export interface InlineStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  variant?: StateVariant;
  action?: {
    label: string;
    onClick: () => void;
    isLoading?: boolean;
  };
  className?: string;
  role?: 'alert' | 'status';
}

const variantStyles: Record<StateVariant, { wrapper: string; icon: string }> = {
  neutral: {
    wrapper: 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]',
    icon: 'text-[var(--text-soft)]',
  },
  info: {
    wrapper: 'bg-[var(--info-soft)] border-[var(--info)]/20 text-[var(--text)]',
    icon: 'text-[var(--info)]',
  },
  warning: {
    wrapper: 'bg-[var(--warning-soft)] border-[var(--warning)]/30 text-[var(--text)]',
    icon: 'text-[var(--warning)]',
  },
  danger: {
    wrapper: 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--text)]',
    icon: 'text-[var(--danger)]',
  },
  success: {
    wrapper: 'bg-[var(--success-soft)] border-[var(--success)]/20 text-[var(--text)]',
    icon: 'text-[var(--success)]',
  },
};

export const InlineState: React.FC<InlineStateProps> = ({
  icon,
  title,
  description,
  variant = 'neutral',
  action,
  className,
  role = 'status',
}) => {
  const style = variantStyles[variant];

  return (
    <div
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={cn(
        'p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs leading-relaxed',
        style.wrapper,
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className={cn('w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center', style.icon)}>
          {icon}
        </div>
        <div className="space-y-0.5">
          <div className="font-semibold text-[var(--text)] leading-snug">{title}</div>
          {description && <div className="text-[var(--text-soft)] leading-normal">{description}</div>}
        </div>
      </div>

      {action && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={action.onClick}
          isLoading={action.isLoading}
          className="shrink-0 text-xs w-full sm:w-auto"
        >
          {action.label}
        </Button>
      )}
    </div>
  );
};

