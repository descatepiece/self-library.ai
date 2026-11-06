import React from 'react';
import { motion } from 'motion/react';
import { springSnappy } from '../../lib/motion';
import {
  FileText,
  FileCode,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  Trash2,
  ExternalLink,
} from 'lucide-react';

export type FileProcessingStatus = 'uploaded' | 'scanning' | 'processing' | 'ready' | 'failed' | 'rejected';

export interface FileRowProps {
  id: string;
  name: string;
  size: string;
  status: FileProcessingStatus;
  pageCount?: number;
  detectedLanguage?: string;
  failureReason?: string;
  onRetry?: () => void;
  onDelete?: () => void;
  onPreview?: () => void;
}

export const FileRow: React.FC<FileRowProps> = ({
  name,
  size,
  status,
  pageCount,
  detectedLanguage,
  failureReason,
  onRetry,
  onDelete,
  onPreview,
}) => {
  const getStatusBadge = () => {
    switch (status) {
      case 'ready':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--success-soft)] text-[var(--success)] border border-[var(--success)]/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Ready</span>
          </span>
        );
      case 'scanning':
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--info-soft)] text-[var(--info)] border border-[var(--info)]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--info)] animate-pulse" />
            <span>Processing...</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/20">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Failed</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/20">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Rejected</span>
          </span>
        );
      case 'uploaded':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-3)] text-[var(--text-soft)] border border-[var(--border)]">
            <Clock className="w-3.5 h-3.5" />
            <span>Queued</span>
          </span>
        );
    }
  };

  const isPdf = name.toLowerCase().endsWith('.pdf');
  const isImage = /\.(jpg|jpeg|png|webp)$/i.test(name);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="p-3.5 sm:p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-1"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--primary)]">
          {isPdf ? <FileText className="w-4 h-4" /> : isImage ? <ImageIcon className="w-4 h-4" /> : <FileCode className="w-4 h-4" />}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4
              onClick={onPreview}
              className="text-sm font-medium text-[var(--text)] truncate hover:text-[var(--primary)] cursor-pointer transition-colors"
            >
              {name}
            </h4>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--text-soft)] pt-0.5">
            <span>{size}</span>
            {pageCount && (
              <>
                <span className="opacity-40">&bull;</span>
                <span>{pageCount} pages</span>
              </>
            )}
            {detectedLanguage && (
              <>
                <span className="opacity-40">&bull;</span>
                <span className="capitalize">{detectedLanguage}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border)]">
        {getStatusBadge()}

        {status === 'failed' && onRetry && (
          <button
            onClick={onRetry}
            className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-2)] text-xs text-[var(--text-soft)] hover:text-[var(--text)] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        )}

        {onDelete && (
          <button
            onClick={onDelete}
            aria-label={`Delete ${name}`}
            className="p-1.5 rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {failureReason && status === 'failed' && (
        <div className="w-full text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-2 rounded-lg mt-1 border border-[var(--danger)]/20">
          Reason: {failureReason}
        </div>
      )}
    </motion.div>
  );
};

