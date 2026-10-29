import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, BookOpen, Sparkles, ArrowRight, Menu, X } from 'lucide-react';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { href: '/', label: 'Overview' },
    { href: '/features', label: 'Features' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/about', label: 'About' },
    { href: '/privacy', label: 'Privacy & Trust' },
  ];

  return (
    <div
      data-theme="public"
      className="public-theme min-h-screen flex flex-col justify-between bg-public-base text-app-ink"
      style={{
        backgroundImage: 'radial-gradient(circle at 50% 0%, #06110C 0%, #171717 65%, #0E0E0E 100%)',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Editorial Header */}
      <header className="sticky top-0 z-40 bg-[#1E1E1E]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-public-crimson flex items-center justify-center text-white font-bold text-sm shadow-[0_0_15px_rgba(163,28,27,0.35)]">
              S
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-app-ink block leading-none">
                Self Library
              </span>
              <span className="text-[10px] text-app-ink-tertiary">
                Your notes, your language
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-app-ink-secondary">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors hover:text-app-ink ${
                  location === link.href ? 'text-public-crimson font-semibold' : ''
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Action (Desktop) */}
          <div className="hidden sm:flex items-center gap-3">
            {isAuthenticated ? (
              <Link href="/app">
                <Button variant="primary" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Go to App
                </Button>
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/signin">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button variant="primary" size="sm">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex sm:hidden items-center gap-2">
            {isAuthenticated ? (
              <Link href="/app">
                <Button variant="primary" size="sm">
                  App
                </Button>
              </Link>
            ) : (
              <Link href="/signup">
                <Button variant="primary" size="sm">
                  Join
                </Button>
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-1.5 rounded-md text-app-ink-secondary hover:text-app-ink hover:bg-app-surface-muted transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Animated Dropdown Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="sm:hidden border-t border-app-border bg-app-surface px-4 py-3 space-y-1.5 overflow-hidden"
            >
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                    location === link.href
                      ? 'bg-accent-light text-accent font-semibold'
                      : 'text-app-ink-secondary hover:text-app-ink hover:bg-app-surface-subtle'
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="pt-2 border-t border-app-border flex items-center justify-between gap-2">
                {!isAuthenticated ? (
                  <>
                    <Link
                      href="/signin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 text-center py-2 text-xs font-medium text-app-ink-secondary hover:text-app-ink"
                    >
                      Sign In
                    </Link>
                    <Link href="/signup" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                      <Button variant="primary" size="sm" className="w-full">
                        Get Started
                      </Button>
                    </Link>
                  </>
                ) : (
                  <Link href="/app" onClick={() => setMobileMenuOpen(false)} className="w-full">
                    <Button variant="primary" size="sm" className="w-full">
                      Go to Dashboard &rarr;
                    </Button>
                  </Link>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {children}
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-app-border bg-app-surface py-12 px-4 sm:px-6 text-xs text-app-ink-secondary">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-2 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-accent flex items-center justify-center text-white font-bold text-xs">
                S
              </div>
              <span className="font-semibold text-app-ink text-sm">Self Library</span>
            </div>
            <p className="text-xs text-app-ink-tertiary leading-relaxed">
              Personal AI study library. Upload once, ask questions in your mother tongue, grounded strictly in your own notes.
            </p>
          </div>

          <div>
            <h5 className="font-semibold text-app-ink text-xs uppercase tracking-wider mb-3">Product</h5>
            <ul className="space-y-2">
              <li><Link href="/features" className="hover:text-app-ink">Grounded Q&amp;A</Link></li>
              <li><Link href="/features" className="hover:text-app-ink">Mock Test Engine</Link></li>
              <li><Link href="/features" className="hover:text-app-ink">Multilingual Indic Support</Link></li>
              <li><Link href="/pricing" className="hover:text-app-ink">Pricing &amp; Plans</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="font-semibold text-app-ink text-xs uppercase tracking-wider mb-3">Trust &amp; Privacy</h5>
            <ul className="space-y-2">
              <li><Link href="/privacy" className="hover:text-app-ink">Zero Hallucination Policy</Link></li>
              <li><Link href="/privacy" className="hover:text-app-ink">No Model Training on Notes</Link></li>
              <li><Link href="/privacy" className="hover:text-app-ink">India DPDP Act 2023</Link></li>
              <li><Link href="/privacy" className="hover:text-app-ink">Instant Data Deletion</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="font-semibold text-app-ink text-xs uppercase tracking-wider mb-3">Philosophy</h5>
            <p className="text-xs text-app-ink-tertiary italic font-serif">
              &ldquo;Meri notes, meri language, sirf mere notes se jawab.&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-study-success font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Strict Mode by Default</span>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-app-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-app-ink-tertiary">
          <div>&copy; 2026 Self Library. Built for college &amp; regional students across India.</div>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-app-ink">Privacy Policy</Link>
            <Link href="/about" className="hover:text-app-ink">Architecture &amp; Team</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
