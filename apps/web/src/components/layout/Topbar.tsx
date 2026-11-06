import React, { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  HelpCircle,
  Menu,
  ChevronDown,
  LogOut,
  Settings,
  Languages,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useAppTheme } from '../../context/ThemeContext';

export const Topbar: React.FC<{ onOpenMobileMenu?: () => void }> = ({ onOpenMobileMenu }) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { user, signOut } = useAuth();
  const { activeLibrary, libraries, setActiveLibraryId } = useLibrary();
  const { isDark, toggleTheme } = useAppTheme();
  const [location] = useLocation();

  const getPageTitle = () => {
    if (location === '/app') return 'Study Dashboard';
    if (location.startsWith('/app/libraries')) return 'My Libraries';
    if (location.startsWith('/app/ask')) return 'Ask Your Notes';
    if (location.startsWith('/app/tests')) return 'Mock Tests';
    if (location.startsWith('/app/notes')) return 'Notes Studio';
    if (location.startsWith('/app/progress')) return 'Study Progress';
    if (location.startsWith('/app/settings')) return 'Settings & Privacy';
    return 'Self Library';
  };

  return (
    <header className="sticky top-0 z-40 shrink-0 w-full h-14 border-b border-[var(--border)] bg-[var(--sidebar)] px-4 sm:px-6 flex items-center justify-between gap-4 select-none">
      {/* Left: Mobile hamburger + Section Title + Scope */}
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden p-1.5 rounded-md text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-[var(--text)] tracking-tight truncate">
            {getPageTitle()}
          </h2>

          {activeLibrary && (location.startsWith('/app/ask') || location.startsWith('/app/tests')) && (
            <div className="hidden sm:flex items-center gap-1.5 pl-2.5 border-l border-[var(--border)]">
              <span className="text-xs text-[var(--text-soft)]">Scope:</span>
              <select
                aria-label="Select study library scope"
                value={activeLibrary.id}
                onChange={(e) => setActiveLibraryId(e.target.value)}
                className="bg-[var(--surface)] border border-[var(--border)] text-xs rounded px-2 py-1 text-[var(--text)] font-medium focus:outline-none focus:border-[var(--primary)]"
              >
                {libraries.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Right: Language chip, Search, Theme toggle, Help, Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Language Chip (DESIGN.md #5) */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-soft)]">
          <Languages className="w-3.5 h-3.5 text-[var(--primary)]" />
          <span className="font-medium text-[var(--text)]">Hinglish</span>
        </div>

        {/* Quick Search */}
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-soft)] w-44 focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]">
          <Search className="w-3.5 h-3.5 text-[var(--text-faint)]" />
          <span className="text-[var(--text-faint)]">Search notes...</span>
        </div>

        {/* Public Website Link */}
        <Link
          href="/"
          className="text-xs text-[var(--text-soft)] hover:text-[var(--text)] hidden sm:flex items-center gap-1 transition-colors px-2 py-1"
        >
          <span>Overview</span>
        </Link>

        {/* Theme Switcher Toggle (Sun / Moon) - DESIGN.md #7 */}
        <button
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="relative flex items-center gap-1.5 p-1.5 px-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-3)] text-[var(--text)] transition-all cursor-pointer"
        >
          <motion.div
            initial={false}
            animate={{ rotate: isDark ? 0 : 180, scale: [0.88, 1] }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="flex items-center justify-center"
          >
            {isDark ? (
              <Moon className="w-4 h-4 text-emerald-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </motion.div>
          <span className="hidden sm:inline text-[11px] font-medium text-[var(--text-soft)]">
            {isDark ? 'Dark' : 'Light'}
          </span>
        </button>

        {/* Help icon */}
        <Link
          href="/about"
          className="p-1.5 rounded-md text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
          title="About Self Library"
          aria-label="About Self Library"
        >
          <HelpCircle className="w-4 h-4" />
        </Link>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
            aria-haspopup="menu"
            aria-label="Student profile menu"
            className="flex items-center gap-2 p-1 pl-1.5 rounded-lg hover:bg-[var(--surface)] text-xs text-[var(--text)] font-medium transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] flex items-center justify-center font-bold text-xs">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'S'}
            </div>
            <span className="hidden sm:inline-block max-w-[100px] truncate text-[var(--text)]">
              {user?.displayName || 'Student'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-soft)]" />
          </button>

          <AnimatePresence>
            {showProfileMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowProfileMenu(false)}
                  aria-hidden="true"
                />
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  role="menu"
                  className="absolute right-0 mt-2 w-52 bg-[var(--surface)] rounded-xl border border-[var(--border)] shadow-2 py-1 z-40 text-xs"
                >
                  <div className="px-3 py-2 border-b border-[var(--border)]">
                    <div className="font-semibold text-[var(--text)] truncate">{user?.displayName}</div>
                    <div className="text-[11px] text-[var(--text-soft)] truncate">{user?.email}</div>
                    <div className="mt-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]">
                        {user?.plan === 'pro' ? 'Pro Plan' : 'Free Student'}
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/app/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5 text-[var(--text-soft)]" />
                    <span>Settings &amp; Preferences</span>
                  </Link>

                  {user?.email?.toLowerCase() === 'descatelaptop@gmail.com' && (
                    <Link
                      href="/admin"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-emerald-500 hover:bg-emerald-500/10 transition-colors font-medium"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Admin Console</span>
                    </Link>
                  )}

                  <div className="border-t border-[var(--border)] pt-1">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
