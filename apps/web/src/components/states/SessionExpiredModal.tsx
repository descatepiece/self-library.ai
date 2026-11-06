import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '../ui/Button';
import { Lock, ShieldCheck, LogOut } from 'lucide-react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../lib/i18n';

export interface SessionExpiredModalProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const SessionExpiredModal: React.FC<SessionExpiredModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [, setLocation] = useLocation();
  const { signOut } = useAuth();
  const { t } = useI18n();

  const handleLogin = () => {
    // Preserve current route in returnTo so student returns right to their notes/test
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('selflib_return_to', window.location.pathname);
    }
    onClose?.();
    setLocation('/signin');
  };

  const handleSignOut = () => {
    signOut();
    onClose?.();
    setLocation('/signin');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="session-expired-title"
          aria-describedby="session-expired-desc"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-md p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2 text-center space-y-5 z-10 select-none"
          >
            {/* Tinted icon circle with Lock */}
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center shadow-1">
                <Lock className="w-8 h-8" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 id="session-expired-title" className="text-xl font-semibold text-[var(--text)] tracking-tight">
                {t('session.expired_title', 'Session khatam ho gaya')}
              </h3>
              <p id="session-expired-desc" className="text-sm text-[var(--text-soft)] leading-relaxed max-w-[42ch] mx-auto">
                {t('session.expired_desc', 'Suraksha ke liye session logout ho gaya. Dubara login karo, tumhara likha hua kaam wahin rahega.')}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center gap-2 text-xs text-[var(--text-soft)]">
              <ShieldCheck className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span>Drafts &amp; in-progress answers are safely saved in memory.</span>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="cta"
                size="md"
                onClick={handleLogin}
                className="w-full sm:w-auto min-w-[150px]"
                autoFocus
              >
                {t('session.login_again', 'Login karo')}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleSignOut}
                icon={<LogOut className="w-3.5 h-3.5" />}
                className="w-full sm:w-auto"
              >
                {t('session.logout', 'Sign Out')}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

