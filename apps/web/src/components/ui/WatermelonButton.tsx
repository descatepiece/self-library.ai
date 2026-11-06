import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/utils';

interface WatermelonButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'champagne' | 'amber' | 'watermelon' | 'rind' | 'glass' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const WatermelonButton: React.FC<WatermelonButtonProps> = ({
  children,
  variant = 'watermelon',
  size = 'md',
  icon,
  className,
  ...props
}) => {
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2 text-sm rounded-xl gap-2 font-medium',
    lg: 'px-6 py-3 text-base rounded-2xl gap-2.5 font-semibold',
  };

  const variantStyles = {
    champagne:
      'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_30px_rgba(16,185,129,0.55)] border border-emerald-400/40 font-medium',
    amber:
      'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-[0_0_20px_rgba(225,29,72,0.35)] hover:shadow-[0_0_30px_rgba(225,29,72,0.55)] border border-rose-400/40 font-medium',
    watermelon:
      'bg-gradient-to-r from-rose-600 via-rose-500 to-emerald-600 text-white shadow-[0_0_25px_rgba(225,29,72,0.45)] hover:shadow-[0_0_35px_rgba(225,29,72,0.65)] border border-rose-400/40 font-medium',
    rind:
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_30px_rgba(16,185,129,0.55)] border border-emerald-400/30 font-medium',
    glass:
      'bg-slate-900/80 hover:bg-slate-800/90 text-white border border-white/10 hover:border-emerald-500/40 backdrop-blur-md shadow-lg',
    outline:
      'bg-transparent hover:bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 hover:border-emerald-400',
    ghost:
      'bg-transparent hover:bg-white/5 text-slate-300 hover:text-white border-transparent',
  };

  return (
    <motion.button
      whileHover={{ scale: 1.04, y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={cn(
        'inline-flex items-center justify-center transition-colors relative overflow-hidden group cursor-pointer',
        sizeStyles[size],
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {/* Light sheen hover animation */}
      <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none" />
      
      {icon && <span className="relative z-10 flex items-center">{icon}</span>}
      <span className="relative z-10 flex items-center">{children}</span>
    </motion.button>
  );
};

