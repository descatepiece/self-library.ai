import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { motion, AnimatePresence } from 'motion/react';
import { DocumentPreviewModal } from '../shared/DocumentPreviewModal';
import { useLibrary } from '../../context/LibraryContext';
import { useLocation } from 'wouter';
import { useAppTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { previewDoc, setPreviewDoc, setActiveLibraryId } = useLibrary();
  const [location, setLocation] = useLocation();
  const { theme } = useAppTheme();

  const handleAskDocument = (doc: any) => {
    setActiveLibraryId(doc.libraryId);
    setLocation('/app/ask');
  };

  const isBlack = theme === 'black';

  return (
    <div
      data-theme={isBlack ? 'dark' : 'light'}
      data-app-theme={theme}
      className={`app-theme relative flex h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--text)] transition-colors duration-200 font-sans`}
    >
      {/* Cinematic Blurred Background Wallpaper Overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-500"
        style={{
          backgroundImage: 'url(/bg-hero.jpg)',
          filter: isBlack ? 'blur(55px) brightness(0.28) saturate(1.2)' : 'blur(55px) brightness(0.92) opacity(0.35)',
          transform: 'scale(1.15)', // prevent blur white edge leak
        }}
      />

      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block h-full shrink-0 border-r border-[var(--border)] relative z-10">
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
              className="relative w-64 h-full bg-app-surface shadow-modal z-10"
            >
              <Sidebar onCloseMobile={() => setIsMobileMenuOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10">
        <Topbar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        <main
          className={cn(
            'flex-1 px-4 sm:px-8 max-w-6xl w-full mx-auto',
            location.startsWith('/app/ask')
              ? 'overflow-hidden flex flex-col py-3 sm:py-4 h-[calc(100vh-3.5rem)]'
              : 'overflow-y-auto py-6'
          )}
        >
          {children}
        </main>
      </div>

      {/* Global Document Preview Modal */}
      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onAskDocument={handleAskDocument}
      />
    </div>
  );
};

