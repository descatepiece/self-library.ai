import React from 'react';
import { useLocation, Link } from 'wouter';
import {
  LayoutDashboard,
  Library as LibraryIcon,
  MessageSquare,
  FileCheck2,
  BookOpen,
  TrendingUp,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export const Sidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const [location] = useLocation();
  const { user } = useAuth();

  const navItems: NavItem[] = [
    {
      href: '/app',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      href: '/app/libraries',
      label: 'My Libraries',
      icon: <LibraryIcon className="w-4 h-4" />,
    },
    {
      href: '/app/ask',
      label: 'Ask Your Notes',
      icon: <MessageSquare className="w-4 h-4" />,
      badge: 'Strict RAG',
    },
    {
      href: '/app/tests',
      label: 'Mock Tests',
      icon: <FileCheck2 className="w-4 h-4" />,
    },
    {
      href: '/app/notes',
      label: 'Notes Studio',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      href: '/app/progress',
      label: 'Progress',
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      href: '/app/settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <aside className="w-64 h-full bg-mocha-800 border-r border-champagne/15 flex flex-col justify-between select-none transition-colors duration-300">
      <div className="p-4 space-y-6">
        {/* Brand Header */}
        <Link href="/app" onClick={onCloseMobile} className="flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-emerald-400 to-rose-500 flex items-center justify-center text-white font-bold text-sm shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            S
          </div>
          <div>
            <h1 className="text-sm font-semibold text-app-ink tracking-tight leading-none font-serif">
              Self Library
            </h1>
            <span className="text-[10px] text-app-ink-tertiary block mt-0.5 font-sans">
              AI Study Companion
            </span>
          </div>
        </Link>

        {/* Navigation Items */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const isActive =
              item.href === '/app'
                ? location === '/app'
                : location.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  'flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-champagne/15 text-champagne font-semibold border-l-2 border-champagne shadow-sm'
                    : 'text-app-ink-secondary hover:text-app-ink hover:bg-mocha-700/40'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className={cn(isActive ? 'text-champagne' : 'text-app-ink-tertiary')}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber/20 text-amber-300 border border-amber/30">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Info / Plan Card */}
      <div className="p-4 border-t border-champagne/15 space-y-3">
        <div className="p-3 rounded-lg bg-mocha-900/70 border border-champagne/15 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-app-ink">
            <span>Free Student Plan</span>
            <span className="text-app-ink-tertiary font-mono">11.6 MB / 100 MB</span>
          </div>
          <div className="w-full bg-mocha-700/60 h-1.5 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-400 to-rose-500 h-full w-[11%]" />
          </div>
          <div className="flex items-center justify-between text-[10px] text-app-ink-tertiary pt-0.5">
            <span>Strict Zero-Hallucination</span>
            <span className="text-emerald-400 font-medium flex items-center gap-0.5">
              <ShieldCheck className="w-3 h-3 text-emerald-400" /> Grounded
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-app-ink-tertiary">
          <span>Self Library v0.1</span>
          <Link href="/privacy" className="hover:text-champagne transition-colors">
            Privacy &amp; DPDP
          </Link>
        </div>
      </div>
    </aside>
  );
};

