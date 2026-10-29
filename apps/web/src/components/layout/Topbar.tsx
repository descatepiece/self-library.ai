import React, { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  HelpCircle,
  Menu,
  ChevronDown,
  User,
  LogOut,
  Settings,
  Sparkles,
  BookOpen,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useAppTheme } from '../../context/ThemeContext';
import { Badge } from '../ui/Badge';

export const Topbar: React.FC<{ onOpenMobileMenu?: () => void }> = ({ onOpenMobileMenu }) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { user, signOut } = useAuth();
  const { activeLibrary, libraries, setActiveLibraryId } = useLibrary();
  const { theme, toggleTheme } = useAppTheme();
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
    <header className="h-14 border-b border-champagne/15 bg-mocha-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Left: Mobile hamburger + Context / Title */}
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden p-1.5 rounded-md text-app-ink-secondary hover:text-app-ink hover:bg-mocha-700/50 transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-app-ink tracking-tight font-serif">
            {getPageTitle()}
          </h2>

          {activeLibrary && (location.startsWith('/app/ask') || location.startsWith('/app/tests')) && (
            <div className="hidden sm:flex items-center gap-1.5 pl-2.5 border-l border-champagne/15">
              <span className="text-xs text-app-ink-tertiary">Scope:</span>
              <select
                aria-label="Select study library scope"
                value={activeLibrary.id}
                onChange={(e) => setActiveLibraryId(e.target.value)}
                className="bg-mocha-900 border border-champagne/20 text-xs rounded px-2 py-1 text-champagne font-medium focus:outline-none focus:border-champagne"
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

      {/* Right: Search, Help, Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Search Trigger */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-mocha-900/90 border border-champagne/15 text-xs text-app-ink-tertiary w-48 focus-within:border-champagne focus-within:ring-1 focus-within:ring-champagne">
          <Search className="w-3.5 h-3.5 text-champagne/70" />
          <span className="text-app-ink-secondary">Search notes...</span>
        </div>

        {/* Public Website Link */}
        <Link
          href="/"
          className="text-xs text-app-ink-secondary hover:text-champagne hidden sm:flex items-center gap-1 transition-colors"
        >
          <span>Overview</span>
        </Link>

        {/* Theme Switcher Toggle (Sun / Moon) */}
        <button
          onClick={toggleTheme}
          aria-label={theme === 'black' ? 'Switch to Bright Mode' : 'Switch to Black Mode'}
          title={theme === 'black' ? 'Switch to Bright Mode' : 'Switch to Black Mode'}
          className="relative flex items-center gap-1 p-1.5 rounded-lg border border-champagne/20 bg-mocha-900/80 hover:bg-mocha-700/60 text-app-ink transition-all cursor-pointer"
        >
          <motion.div
            initial={false}
            animate={{ rotate: theme === 'black' ? 0 : 180, scale: [0.85, 1] }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="flex items-center justify-center"
          >
            {theme === 'black' ? (
              <Moon className="w-4 h-4 text-emerald-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </motion.div>
          <span className="hidden lg:inline text-[11px] font-medium text-app-ink-secondary px-1">
            {theme === 'black' ? 'Black' : 'Bright'}
          </span>
        </button>

        {/* Help icon */}
        <Link
          href="/about"
          className="p-1.5 rounded-md text-app-ink-tertiary hover:text-champagne hover:bg-mocha-700/50 transition-colors"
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
            className="flex items-center gap-2 p-1 pl-1.5 rounded-md hover:bg-mocha-700/50 text-xs text-app-ink font-medium transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-full bg-champagne/20 text-champagne border border-champagne/30 flex items-center justify-center font-bold text-xs">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'S'}
            </div>
            <span className="hidden sm:inline-block max-w-[100px] truncate">
              {user?.displayName || 'Student'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-app-ink-tertiary" />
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
                  className="absolute right-0 mt-2 w-52 bg-mocha-800 rounded-lg border border-champagne/25 shadow-popover py-1 z-40 text-xs"
                >
                  <div className="px-3 py-2 border-b border-champagne/15">
                    <div className="font-semibold text-app-ink truncate">{user?.displayName}</div>
                    <div className="text-[11px] text-app-ink-tertiary truncate">{user?.email}</div>
                    <div className="mt-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-champagne/15 text-champagne border border-champagne/30">
                        {user?.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/app/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-app-ink-secondary hover:text-champagne hover:bg-mocha-700/50 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5 text-champagne/70" />
                    <span>Settings &amp; Preferences</span>
                  </Link>

                  <Link
                    href="/privacy"
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-app-ink-secondary hover:text-champagne hover:bg-mocha-700/50 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span>Privacy &amp; Data Deletion</span>
                  </Link>

                  <div className="border-t border-champagne/15 mt-1 pt-1">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-study-error hover:bg-study-error-bg/50 transition-colors text-left cursor-pointer"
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
