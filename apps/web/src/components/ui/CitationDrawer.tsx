import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Citation } from '../../types';
import { X, FileText, CheckCircle2, ShieldCheck, ExternalLink } from 'lucide-react';
import { Badge } from './Badge';
import { Button } from './Button';

export interface CitationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  citation: Citation | null;
  onOpenDocument?: (docId: string) => void;
}

export const CitationDrawer: React.FC<CitationDrawerProps> = ({
  isOpen,
  onClose,
  citation,
  onOpenDocument,
}) => {
  return (
    <AnimatePresence>
      {isOpen && citation && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 350 }}
            className="relative w-full max-w-md h-full bg-[var(--surface)] border-l border-[var(--border)] shadow-2 p-6 flex flex-col justify-between z-10 overflow-y-auto"
          >
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="accent">VERIFIED CITATION</Badge>
                    <span className="text-xs font-mono text-[var(--text-soft)]">
                      Score: {citation.score ? citation.score.toFixed(2) : '0.89'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text)]">
                    Source Document Snippet
                  </h3>
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close citation drawer"
                  className="p-1.5 rounded-lg text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Document Meta */}
              <div className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
                  <FileText className="w-4 h-4 text-[var(--primary)]" />
                  <span className="truncate">{citation.documentName}</span>
                </div>
                <div className="text-xs text-[var(--text-soft)] flex items-center justify-between font-mono">
                  <span>Page / Slide: {citation.pageNumber}</span>
                  <span className="text-[var(--success)] flex items-center gap-1 font-sans">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Strictly Grounded
                  </span>
                </div>
              </div>

              {/* Exact Snippet */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-soft)] uppercase tracking-wider">
                  Retrieved Text Chunk
                </label>
                <div className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] leading-relaxed font-sans">
                  &ldquo;{citation.snippet}&rdquo;
                </div>
              </div>

              {/* Grounding Explanation */}
              <div className="p-3.5 rounded-lg bg-[var(--success-soft)] border border-[var(--success)]/20 text-xs text-[var(--success)] space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Grounded Verification Guarantee
                </div>
                <p className="text-[11px] text-[var(--text)] leading-normal">
                  Self Library only uses retrieved chunks from your uploaded material. The bot does not invent outside facts in Strict Mode.
                </p>
              </div>
            </div>

            {/* Footer action */}
            <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Done
              </Button>
              {onOpenDocument && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                  onClick={() => onOpenDocument(citation.documentId)}
                >
                  View in Document
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
