import React from 'react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}) => {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-1 select-none',
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-[var(--surface-2)] text-[var(--text-soft)] flex items-center justify-center mb-4 shadow-1">
        <div className="w-7 h-7 flex items-center justify-center text-[var(--primary)]">
          {icon}
        </div>
      </div>
      <h3 className="text-base font-semibold text-[var(--text)] tracking-tight mb-1.5">{title}</h3>
      <p className="text-xs sm:text-sm text-[var(--text-soft)] max-w-sm mb-6 leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button variant="cta" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="outline" size="sm" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
