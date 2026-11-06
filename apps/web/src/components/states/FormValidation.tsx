import React from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface FieldErrorProps {
  id?: string;
  error?: string;
  className?: string;
}

export const FieldError: React.FC<FieldErrorProps> = ({ id, error, className }) => {
  if (!error) return null;

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={cn(
        'flex items-center gap-1.5 text-xs font-medium text-[var(--danger)] mt-1.5 leading-snug',
        className
      )}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{error}</span>
    </div>
  );
};

export interface FieldHintProps {
  id?: string;
  hint?: string;
  className?: string;
}

export const FieldHint: React.FC<FieldHintProps> = ({ id, hint, className }) => {
  if (!hint) return null;

  return (
    <p id={id} className={cn('text-xs text-[var(--text-soft)] mt-1 leading-normal', className)}>
      {hint}
    </p>
  );
};

export interface FormSummaryProps {
  errors: Record<string, string>;
  onFocusField?: (fieldKey: string) => void;
  title?: string;
  className?: string;
}

export const FormSummary: React.FC<FormSummaryProps> = ({
  errors,
  onFocusField,
  title = 'Please correct the following fields before submitting:',
  className,
}) => {
  const errorKeys = Object.keys(errors).filter((k) => !!errors[k]);
  if (errorKeys.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'p-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--text)] text-xs space-y-2 mb-4',
        className
      )}
    >
      <div className="flex items-center gap-2 font-semibold text-[var(--danger)]">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>{title}</span>
      </div>

      <ul className="list-disc pl-5 space-y-1">
        {errorKeys.map((key) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => onFocusField?.(key)}
              className="text-left underline hover:text-[var(--danger)] cursor-pointer"
            >
              <strong className="capitalize">{key.replace(/_/g, ' ')}:</strong> {errors[key]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

