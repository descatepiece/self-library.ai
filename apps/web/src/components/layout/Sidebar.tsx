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
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { LogoMark } from '../shared/LogoMark';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export const Sidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const [location] = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === 'descatelaptop@gmail.com';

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
    ...(isAdmin
      ? [
          {
            href: '/admin',
            label: 'Admin Console',
            icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />,
            badge: 'Admin',
          },
        ]
      : []),
  ];

  return (
    <aside className="w-64 h-full bg-[var(--sidebar)] border-r border-[var(--border)] flex flex-col justify-between select-none transition-colors duration-150">
      <div className="p-4 space-y-6">
        {/* Brand Header as defined in DESIGN.md #3 — double-click to refresh */}
        <Link
          href="/app"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 px-2 group"
          onDoubleClick={(e) => {
            e.preventDefault();
            window.location.reload();
          }}
        >
          <LogoMark size={32} onDoubleClick={() => window.location.reload()} />
          <div>
            <span className="wordmark text-base">
              Self <b>Library</b>
            </span>
            <span className="text-[11px] text-[var(--text-soft)] block font-sans">
              Apne notes, apni bhasha
            </span>
          </div>
        </Link>

        {/* Navigation Items (DESIGN.md #6: active item: --primary-soft, 3px --primary left bar) */}
        <nav className="space-y-1">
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
                  'flex items-center justify-between px-3 py-2 text-xs font-medium transition-all duration-150 cursor-pointer',
                  isActive
                    ? 'bg-[var(--primary-soft)] text-[var(--text)] font-semibold border-l-[3px] border-l-[var(--primary)] rounded-r-lg pl-2.5'
                    : 'text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] rounded-lg'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className={cn('shrink-0', isActive ? 'text-[var(--primary)]' : 'text-[var(--text-soft)]')}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-[var(--highlight-soft)] text-[var(--text)] border border-[var(--border)]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Info / Plan Card */}
      <div className="p-4 border-t border-[var(--border)] space-y-3">
        <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs space-y-2 shadow-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text)]">
            <span>Free Student Plan</span>
            <span className="text-[var(--text-soft)] font-mono">11.6 MB / 100 MB</span>
          </div>
          <div className="w-full bg-[var(--surface-3)] h-1.5 rounded-full overflow-hidden">
            <div className="bg-[var(--primary)] h-full w-[11%]" />
          </div>
          <div className="flex items-center justify-between text-[10px] text-[var(--text-soft)] pt-0.5">
            <span>Strict Zero-Hallucination</span>
            <span className="text-[var(--primary)] font-medium flex items-center gap-0.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Grounded
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-soft)]">
          <span>Self Library v0.1</span>
          <Link href="/privacy" className="hover:text-[var(--text)] transition-colors">
            Privacy Policy
          </Link>
        </div>
      </div>
    </aside>
  );
};
