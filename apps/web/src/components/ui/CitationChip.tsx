import React from 'react';
import { motion } from 'motion/react';
import { springSnappy } from '../../lib/motion';

export interface CitationChipProps {
  id: string; // e.g. "1" or "S1"
  fileName: string;
  page?: number | string;
  snippet?: string;
  onClick?: () => void;
  onHoverSnippet?: (snippet: string) => void;
}

export const CitationChip: React.FC<CitationChipProps> = ({
  id,
  fileName,
  page,
  snippet,
  onClick,
}) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={springSnappy}
      onClick={onClick}
      title={`${fileName}${page ? ` (p. ${page})` : ''}: ${snippet || 'Inspect verified source'}`}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-[var(--highlight-soft)] hover:bg-[var(--highlight)] text-[var(--text)] border border-[var(--border)] transition-colors cursor-pointer select-none mx-0.5"
    >
      <span className="font-semibold text-[var(--accent-text)]">[{id}]</span>
      <span className="max-w-[110px] truncate text-[11px] opacity-80">{fileName}</span>
      {page && <span className="text-[10px] opacity-60">p.{page}</span>}
    </motion.button>
  );
};

