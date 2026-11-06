import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { ArrowRight, Sun, Moon, Menu, X, Shield } from 'lucide-react';
import { LogoMark } from '../shared/LogoMark';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useAppTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Top reading progress indicator
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const links = [
    { href: '/', label: 'Overview' },
    { href: '#problem', label: 'Problem' },
    { href: '#how-it-works', label: 'How it works' },
    { href: '#languages', label: 'Languages' },
    { href: '#mock-tests', label: 'Mock tests' },
    { href: '#faq', label: 'FAQ' },
  ];

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className="relative min-h-screen flex flex-col justify-between transition-colors duration-150 font-sans bg-[var(--bg)] text-[var(--text)]"
    >
      {/* Top Reading Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-[var(--primary)] origin-left z-50"
        style={{ scaleX }}
      />

      {/* Editorial Header */}
      <header className="sticky top-0 z-40 bg-[var(--bg)]/95 backdrop-blur-md border-b border-[var(--border)] transition-colors duration-150">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo — double-click to refresh */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
            onDoubleClick={(e) => {
              e.preventDefault();
              window.location.reload();
            }}
          >
            <LogoMark size={32} onDoubleClick={() => window.location.reload()} />
            <div>
              <span className="wordmark text-lg">
                Self <b>Library</b>
              </span>
              <span className="text-[11px] text-[var(--text-soft)] block font-sans">
                Apne notes, apni bhasha
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-soft)]">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[var(--text)] transition-colors py-1"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button (Sun / Moon) - DESIGN.md #7 */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              {isDark ? (
                <Moon className="w-4 h-4 text-emerald-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </motion.button>

            {/* Auth / App CTA */}
            {isAuthenticated ? (
              <Link href="/app">
                <button className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--cta)] text-[var(--cta-fg)] border border-[var(--cta-border)] hover:bg-[var(--cta-hover)] shadow-1 transition-colors flex items-center gap-1.5 cursor-pointer">
                  <span>Open Library</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/signin">
                  <span className="px-3 py-2 text-sm font-medium text-[var(--text-soft)] hover:text-[var(--text)] cursor-pointer">
                    Sign in
                  </span>
                </Link>
                <Link href="/signup">
                  <button className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--cta)] text-[var(--cta-fg)] border border-[var(--cta-border)] hover:bg-[var(--cta-hover)] shadow-1 transition-colors cursor-pointer">
                    Try free
                  </button>
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-[var(--text-soft)] hover:text-[var(--text)] border border-[var(--border)]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-2 overflow-hidden"
            >
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md text-sm font-medium text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-2 border-t border-[var(--border)] flex gap-2">
                <Link href="/signin" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2 text-sm text-[var(--text)]">
                  Sign in
                </Link>
                <Link href="/signup" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <button className="w-full py-2 rounded-lg text-sm bg-[var(--cta)] text-[var(--cta-fg)] border border-[var(--cta-border)] font-semibold shadow-1">
                    Try free
                  </button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-14 relative z-10">
        {children}
      </main>

      {/* Human-Centered Editorial Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-12 px-4 sm:px-6 text-sm text-[var(--text-soft)] transition-colors duration-150 relative z-10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 cursor-pointer" onDoubleClick={() => window.location.reload()} title="Double-click to refresh">
              <LogoMark size={24} onDoubleClick={() => window.location.reload()} />
              <span className="wordmark text-base">
                Self <b>Library</b>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-soft)]">
              A private AI study companion where answers come exclusively from your uploaded notes, in the language you study in.
            </p>
          </div>

          <div>
            <h5 className="font-semibold text-[var(--text)] text-xs uppercase tracking-wider mb-3">Study</h5>
            <ul className="space-y-2 text-xs">
              <li><a href="#how-it-works" className="hover:text-[var(--text)]">How it works</a></li>
              <li><a href="#languages" className="hover:text-[var(--text)]">Languages (Hinglish, Marathi...)</a></li>
              <li><a href="#mock-tests" className="hover:text-[var(--text)]">Mock Tests</a></li>
              <li><Link href="/pricing" className="hover:text-[var(--text)]">Free &amp; Pro Plans</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="font-semibold text-[var(--text)] text-xs uppercase tracking-wider mb-3">Trust</h5>
            <ul className="space-y-2 text-xs">
              <li><Link href="/privacy" className="hover:text-[var(--text)]">Your Notes Stay Private</Link></li>
              <li><Link href="/privacy" className="hover:text-[var(--text)]">Never Used to Train AI</Link></li>
              <li><Link href="/privacy" className="hover:text-[var(--text)]">India DPDP Act 2023</Link></li>
              <li><Link href="/privacy" className="hover:text-[var(--text)]">Delete Notes Anytime</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="font-semibold text-[var(--text)] text-xs uppercase tracking-wider mb-3">Promise</h5>
            <p className="text-xs italic font-serif text-[var(--text)] leading-relaxed">
              &ldquo;Meri notes, meri language, sirf mere notes se jawab.&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-[var(--primary)] font-medium">
              <Shield className="w-3.5 h-3.5" />
              <span>Strict mode enabled by default</span>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-soft)]">
          <div>&copy; 2026 Self Library. Built with care for students across India.</div>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-[var(--text)]">Privacy Policy</Link>
            <Link href="/about" className="hover:text-[var(--text)]">About Self Library</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
