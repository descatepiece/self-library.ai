import React, { useState } from 'react';
import { motion } from 'motion/react';
import { springSnappy } from '../../lib/motion';
import { Check, X } from 'lucide-react';

export interface OptionButtonProps {
  id: string | number;
  label: string; // e.g. "A", "B"
  text: string;
  status?: 'default' | 'selected' | 'correct' | 'wrong';
  disabled?: boolean;
  onClick?: () => void;
}

export const OptionButton: React.FC<OptionButtonProps> = ({
  label,
  text,
  status = 'default',
  disabled = false,
  onClick,
}) => {
  const getStyles = () => {
    switch (status) {
      case 'correct':
        return 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--text)] font-medium shadow-1';
      case 'wrong':
        return 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger)]';
      case 'selected':
        return 'bg-[var(--primary-soft)] border-[var(--primary)] text-[var(--text)] font-medium ring-1 ring-[var(--primary)]';
      case 'default':
      default:
        return 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-2)] hover:border-[var(--border-strong)]';
    }
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.005, y: -0.5 }}
      whileTap={disabled ? undefined : { scale: 0.99 }}
      transition={springSnappy}
      onClick={onClick}
      disabled={disabled}
      className={`w-full p-3.5 sm:p-4 rounded-xl border text-left text-sm flex items-start gap-3 transition-colors cursor-pointer select-none ${getStyles()}`}
    >
      <div
        className={`w-6 h-6 rounded-md border flex items-center justify-center font-mono text-xs shrink-0 mt-0.5 ${
          status === 'correct'
            ? 'bg-[var(--success)] text-white border-[var(--success)]'
            : status === 'wrong'
            ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
            : status === 'selected'
            ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]'
            : 'bg-[var(--surface-2)] text-[var(--text-soft)] border-[var(--border)]'
        }`}
      >
        {status === 'correct' ? <Check className="w-3.5 h-3.5" /> : status === 'wrong' ? <X className="w-3.5 h-3.5" /> : label}
      </div>
      <span className="flex-1 leading-relaxed pt-0.5">{text}</span>
    </motion.button>
  );
};

