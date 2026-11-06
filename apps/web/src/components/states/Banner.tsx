import React from 'react';
import { StateVariant } from '../../lib/errors';
import { cn } from '../../lib/utils';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface BannerProps {
  icon: React.ReactNode;
  message: string;
  variant?: StateVariant;
  action?: {
    label: string;
    onClick: () => void;
  };
  onDismiss?: () => void;
  visible?: boolean;
  role?: 'alert' | 'status';
}

const variantStyles: Record<StateVariant, { bar: string; icon: string }> = {
  neutral: {
    bar: 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)]',
    icon: 'text-[var(--text-soft)]',
  },
  info: {
    bar: 'bg-[var(--info-soft)] text-[var(--text)] border-[var(--info)]/30',
    icon: 'text-[var(--info)]',
  },
  warning: {
    bar: 'bg-[var(--warning-soft)] text-[var(--text)] border-[var(--warning)]/30',
    icon: 'text-[var(--warning)]',
  },
  danger: {
    bar: 'bg-[var(--danger-soft)] text-[var(--text)] border-[var(--danger)]/30',
    icon: 'text-[var(--danger)]',
  },
  success: {
    bar: 'bg-[var(--success-soft)] text-[var(--text)] border-[var(--success)]/30',
    icon: 'text-[var(--success)]',
  },
};

export const Banner: React.FC<BannerProps> = ({
  icon,
  message,
  variant = 'warning',
  action,
  onDismiss,
  visible = true,
  role = 'alert',
}) => {
  const style = variantStyles[variant];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          role={role}
          aria-live={role === 'alert' ? 'assertive' : 'polite'}
          className={cn(
            'w-full border-b px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-medium z-30 select-none overflow-hidden',
            style.bar
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={cn('w-4 h-4 shrink-0 flex items-center justify-center', style.icon)}>
              {icon}
            </span>
            <span className="truncate leading-tight text-[var(--text)]">{message}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                className="underline font-semibold hover:opacity-85 cursor-pointer text-xs text-[var(--text)]"
              >
                {action.label}
              </button>
            )}

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss banner notification"
                className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-soft)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

