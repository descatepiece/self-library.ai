import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, ...props }) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-md bg-[var(--surface-3)]/60 animate-pulse transition-opacity',
        className
      )}
      {...props}
    />
  );
};

export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className,
}) => {
  return (
    <div aria-hidden="true" className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn('h-3.5', i === lines - 1 ? 'w-3/5' : 'w-full')}
        />
      ))}
    </div>
  );
};

export const SkeletonFileRow: React.FC = () => {
  return (
    <div aria-hidden="true" className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 shadow-1">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
        <div className="space-y-1.5 flex-1 min-w-0">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      <Skeleton className="w-16 h-6 rounded-full" />
    </div>
  );
};

export const SkeletonCard: React.FC = () => {
  return (
    <div aria-hidden="true" className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-1 space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="w-14 h-5 rounded" />
      </div>
      <Skeleton className="h-3.5 w-3/4" />
      <Skeleton className="h-3.5 w-2/3" />
      <div className="pt-2 flex items-center justify-between border-t border-[var(--border)]">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-7 w-24 rounded-lg" />
      </div>
    </div>
  );
};

export const SkeletonChatMessage: React.FC<{ role?: 'assistant' | 'user' }> = ({ role = 'assistant' }) => {
  return (
    <div aria-hidden="true" className={cn('flex flex-col space-y-2', role === 'user' ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'p-4 rounded-xl border border-[var(--border)] max-w-[80%] w-full space-y-2',
          role === 'user' ? 'bg-[var(--primary-soft)]' : 'bg-[var(--surface)]'
        )}
      >
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-5/6" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
    </div>
  );
};

