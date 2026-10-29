import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface WatermelonTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const WatermelonTabs: React.FC<WatermelonTabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex items-center p-1.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl gap-1 overflow-x-auto no-scrollbar',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap z-10 cursor-pointer',
              isActive
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            )}
          >
            {isActive && (
              <motion.div
                layoutId="active-tab-glow"
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-watermelon-600/90 via-rose-500/90 to-watermelon-500/90 shadow-[0_0_20px_rgba(244,63,94,0.4)] border border-watermelon-400/40 -z-10"
                transition={{ type: 'spring', stiffness: 450, damping: 30 }}
              />
            )}
            {tab.icon && <span className="text-sm">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={cn(
                  'text-[10px] px-1.5 py-0.5 rounded-full font-mono',
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

