import React from 'react';
import { cn } from '../../lib/utils';

interface WatermelonBadgeProps {
  children: React.ReactNode;
  variant?: 'champagne' | 'amber' | 'crimson' | 'watermelon' | 'rind' | 'cyan' | 'purple' | 'slate';
  pulse?: boolean;
  className?: string;
  icon?: React.ReactNode;
}

export const WatermelonBadge: React.FC<WatermelonBadgeProps> = ({
  children,
  variant = 'watermelon',
  pulse = false,
  className,
  icon,
}) => {
  const variantStyles = {
    champagne: 'bg-champagne/15 text-champagne border-champagne/30 shadow-[0_0_15px_-3px_rgba(244,217,160,0.25)]',
    amber: 'bg-amber/15 text-amber-300 border-amber/35 shadow-[0_0_15px_-3px_rgba(200,121,44,0.22)]',
    crimson: 'bg-[#A31C1B]/15 text-rose-400 border-[#A31C1B]/35 shadow-[0_0_15px_-3px_rgba(163,28,27,0.25)]',
    watermelon: 'bg-[#A31C1B]/15 text-rose-400 border-[#A31C1B]/35 shadow-[0_0_15px_-3px_rgba(163,28,27,0.25)]',
    rind: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_-3px_rgba(16,185,129,0.25)]',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 shadow-[0_0_15px_-3px_rgba(6,182,212,0.25)]',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30 shadow-[0_0_15px_-3px_rgba(168,85,247,0.25)]',
    slate: 'bg-slate-800/60 text-slate-300 border-slate-700/60',
  };

  const dotColors = {
    champagne: 'bg-champagne',
    amber: 'bg-amber',
    crimson: 'bg-[#A31C1B]',
    watermelon: 'bg-[#A31C1B]',
    rind: 'bg-emerald-400',
    cyan: 'bg-cyan-400',
    purple: 'bg-purple-400',
    slate: 'bg-slate-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border tracking-wide transition-all duration-200 select-none backdrop-blur-md',
        variantStyles[variant],
        className
      )}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', dotColors[variant])} />
          <span className={cn('relative inline-flex rounded-full h-2 w-2', dotColors[variant])} />
        </span>
      )}
      {icon && <span className="text-xs">{icon}</span>}
      {children}
    </span>
  );
};

