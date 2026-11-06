import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Button } from '../ui/Button';
import { StateVariant } from '../../lib/errors';
import { cn } from '../../lib/utils';
import { ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';

export interface StateCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  variant?: StateVariant;
  primaryAction?: {
    label: string;
    onClick: () => void;
    isLoading?: boolean;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  supportCode?: string;
  details?: React.ReactNode;
  className?: string;
  role?: 'alert' | 'status' | 'region';
}

const variantStyles: Record<StateVariant, { circle: string; icon: string }> = {
  neutral: {
    circle: 'bg-[var(--surface-2)] text-[var(--text-soft)]',
    icon: 'text-[var(--text)]',
  },
  info: {
    circle: 'bg-[var(--info-soft)] text-[var(--info)]',
    icon: 'text-[var(--info)]',
  },
  warning: {
    circle: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    icon: 'text-[var(--warning)]',
  },
  danger: {
    circle: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    icon: 'text-[var(--danger)]',
  },
  success: {
    circle: 'bg-[var(--success-soft)] text-[var(--success)]',
    icon: 'text-[var(--success)]',
  },
};

export const StateCard: React.FC<StateCardProps> = ({
  icon,
  title,
  description,
  variant = 'neutral',
  primaryAction,
  secondaryAction,
  supportCode,
  details,
  className,
  role = 'status',
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const style = variantStyles[variant];

  const handleCopyCode = () => {
    if (supportCode) {
      navigator.clipboard.writeText(supportCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={cn(
        'max-w-[480px] w-full mx-auto p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-center shadow-1 space-y-4 my-auto select-none',
        className
      )}
    >
      {/* 48px Icon in Soft Tinted Circle */}
      <div className="flex justify-center">
        <div
          className={cn(
            'w-16 h-16 rounded-2xl flex items-center justify-center transition-colors',
            style.circle
          )}
        >
          <div className={cn('w-8 h-8 flex items-center justify-center', style.icon)}>
            {icon}
          </div>
        </div>
      </div>

      {/* Title & Description */}
      <div className="space-y-1.5">
        <h3 className="text-xl font-semibold text-[var(--text)] tracking-tight leading-snug">
          {title}
        </h3>
        <p className="text-sm text-[var(--text-soft)] max-w-[52ch] mx-auto leading-relaxed">
          {description}
        </p>
      </div>

      {/* Actions: One Filled Main Action (--cta) + Quiet Secondary Action */}
      {(primaryAction || secondaryAction) && (
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          {primaryAction && (
            <Button
              type="button"
              variant="cta"
              size="md"
              onClick={primaryAction.onClick}
              isLoading={primaryAction.isLoading}
              icon={primaryAction.icon}
              className="w-full sm:w-auto min-w-[140px]"
            >
              {primaryAction.label}
            </Button>
          )}

          {secondaryAction && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={secondaryAction.onClick}
              className="w-full sm:w-auto"
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}

      {/* Optional Collapsible Technical Details with Support Code only */}
      {(supportCode || details) && (
        <div className="pt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-faint)] hover:text-[var(--text)] transition-colors cursor-pointer py-1"
          >
            <span>Technical Reference</span>
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showDetails && (
            <div className="mt-2 p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-left text-xs font-mono text-[var(--text-soft)] space-y-2">
              {supportCode && (
                <div className="flex items-center justify-between">
                  <span>Support Reference:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[var(--text)]">{supportCode}</span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-1 rounded hover:bg-[var(--surface-3)] text-[var(--text)] transition-colors"
                      title="Copy code"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}
              {details && <div className="text-[11px] leading-relaxed pt-1 border-t border-[var(--border)]">{details}</div>}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

