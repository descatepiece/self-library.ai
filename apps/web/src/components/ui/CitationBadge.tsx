import React from 'react';
import { Citation } from '../../types';
import { FileText } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface CitationBadgeProps {
  citation: Citation;
  index?: number;
  onClick: (c: Citation) => void;
  className?: string;
}

export const CitationBadge: React.FC<CitationBadgeProps> = ({
  citation,
  index,
  onClick,
  className,
}) => {
  return (
    <button
      onClick={() => onClick(citation)}
      type="button"
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-mono rounded bg-[var(--highlight-soft)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--highlight-soft)]/80 transition-colors cursor-pointer select-none align-baseline ml-1',
        className
      )}
      title={`${citation.documentName} • Page ${citation.pageNumber}`}
    >
      <FileText className="w-2.5 h-2.5 opacity-70" />
      <span>
        [S{index !== undefined ? index + 1 : citation.chunkId ? citation.chunkId.replace(/\D/g, '') || '1' : '1'}]
      </span>
      <span className="opacity-80 text-[10px]">p.{citation.pageNumber}</span>
    </button>
  );
};
