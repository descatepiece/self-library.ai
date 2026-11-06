import React from 'react';
import { motion } from 'motion/react';

export const HighlighterStroke: React.FC<{
  children: React.ReactNode;
  className?: string;
  color?: string;
}> = ({ children, className = '' }) => {
  return (
    <span className={`relative inline-block ${className}`}>
      <span className="relative z-10">{children}</span>
      <motion.svg
        initial={{ width: 0, opacity: 0 }}
        whileInView={{ width: '105%', opacity: 0.85 }}
        viewport={{ once: true, margin: '-20px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="absolute left-[-2.5%] bottom-[2px] h-[40%] -z-0 pointer-events-none overflow-visible"
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
      >
        <path
          d="M0,12 C25,6 75,14 100,8 L100,18 C70,16 30,19 0,17 Z"
          fill="var(--highlight, #F6D860)"
        />
      </motion.svg>
    </span>
  );
};

export const MarginNote: React.FC<{
  note: string;
  className?: string;
  arrowPosition?: 'left' | 'right' | 'bottom';
}> = ({ note, className = '', arrowPosition = 'left' }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
      whileInView={{ opacity: 1, scale: 1, rotate: -1.5 }}
      viewport={{ once: true }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      className={`font-handwriting text-base sm:text-lg text-[var(--accent-text,#B84A17)] flex items-center gap-1.5 select-none ${className}`}
    >
      {arrowPosition === 'left' && (
        <svg className="w-5 h-5 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span>{note}</span>
      {arrowPosition === 'right' && (
        <svg className="w-5 h-5 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2">
          <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </motion.div>
  );
};

