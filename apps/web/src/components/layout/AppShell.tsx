import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { motion, AnimatePresence } from 'motion/react';
import { DocumentPreviewModal } from '../shared/DocumentPreviewModal';
import { useLibrary } from '../../context/LibraryContext';
import { useLocation } from 'wouter';
import { useAppTheme } from '../../context/ThemeContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSessionGuard } from '../../hooks/useSessionGuard';
import { Banner } from '../states/Banner';
import { SessionExpiredModal } from '../states/SessionExpiredModal';
import { WifiOff, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { previewDoc, setPreviewDoc, setActiveLibraryId } = useLibrary();
  const [, setLocation] = useLocation();
  const { isDark } = useAppTheme();
  const { isOnline, wasOffline } = useOnlineStatus();
  const { isSessionExpired, dismissExpiry } = useSessionGuard();
  const { t } = useI18n();

  const handleAskDocument = (doc: any) => {
    setActiveLibraryId(doc.libraryId);
    setLocation('/app/ask');
  };

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className="relative flex h-[100dvh] w-screen overflow-hidden bg-[var(--bg)] text-[var(--text)] font-sans"
    >
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block h-full shrink-0 border-r border-[var(--border)] relative z-20">
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-64 h-full bg-[var(--sidebar)] border-r border-[var(--border)] shadow-2 z-10"
            >
              <Sidebar onCloseMobile={() => setIsMobileMenuOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area (Topbar stays visible at all times - DESIGN.md #5) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 w-full relative z-10">
        <Topbar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        {/* Global Offline Banner (DESIGN.md State #4) */}
        {!isOnline && (
          <Banner
            icon={<WifiOff className="w-4 h-4" />}
            message={t('offline.banner', 'Internet nahi hai. Tumhara kaam aur drafts safe hain.')}
            variant="warning"
            role="alert"
          />
        )}

        {/* Reconnected notification banner */}
        {isOnline && wasOffline && (
          <Banner
            icon={<CheckCircle2 className="w-4 h-4 text-[var(--success)]" />}
            message={t('offline.reconnected', 'Wapas online ho gaye. Ab sawal bhej sakte ho.')}
            variant="success"
            role="status"
          />
        )}

        <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Document Preview Modal */}
      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onAskDocument={handleAskDocument}
      />

      {/* Global Session Expired Modal (DESIGN.md State #8) */}
      <SessionExpiredModal
        isOpen={isSessionExpired}
        onClose={dismissExpiry}
      />
    </div>
  );
};
