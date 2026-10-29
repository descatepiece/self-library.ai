import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-app-ink tracking-tight"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 text-app-ink-tertiary pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              'w-full px-3 py-2 text-sm rounded-md bg-app-surface text-app-ink border border-app-border',
              'placeholder:text-app-ink-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all',
              leftIcon && 'pl-9',
              error && 'border-study-error focus:border-study-error focus:ring-study-error',
              className
            )}
            {...props}
          />
        </div>

        {error ? (
          <p className="text-xs text-study-error">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-app-ink-tertiary">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

