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
      'bg-gradient-to-r from-champagne via-champagne-300 to-amber text-[#17120E] shadow-[0_0_20px_rgba(244,217,160,0.35)] hover:shadow-[0_0_30px_rgba(244,217,160,0.55)] border border-champagne/40 font-medium',
    amber:
      'bg-gradient-to-r from-amber to-amber-600 text-white shadow-[0_0_20px_rgba(200,121,44,0.35)] hover:shadow-[0_0_30px_rgba(200,121,44,0.55)] border border-amber/40 font-medium',
    watermelon:
      'bg-gradient-to-r from-[#A31C1B] to-[#881615] text-white shadow-[0_0_20px_rgba(163,28,27,0.4)] hover:shadow-[0_0_30px_rgba(163,28,27,0.6)] border border-rose-400/30 font-medium',
    rind:
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_30px_rgba(16,185,129,0.55)] border border-emerald-400/30',
    glass:
      'bg-mocha-900/70 hover:bg-mocha-800 text-champagne border border-champagne/20 hover:border-champagne/40 backdrop-blur-md shadow-lg',
    outline:
      'bg-transparent hover:bg-champagne/15 text-champagne border border-champagne/40 hover:border-champagne',
    ghost:
      'bg-transparent hover:bg-mocha-800/60 text-app-ink-secondary hover:text-champagne border-transparent',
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

