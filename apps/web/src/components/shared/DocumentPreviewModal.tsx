import React from 'react';
import { Dialog } from '../ui/Dialog';
import { StudyDocument } from '../../types';
import { ProcessingStatusBadge } from '../ui/ProcessingStatusBadge';
import { FileText, Calendar, HardDrive, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';

export interface DocumentPreviewModalProps {
  doc: StudyDocument | null;
  onClose: () => void;
  onAskDocument?: (doc: StudyDocument) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  onClose,
  onAskDocument,
}) => {
  if (!doc) return null;

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <Dialog
      isOpen={!!doc}
      onClose={onClose}
      title={doc.filename}
      description={`Document preview and vector status`}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Meta Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-lg bg-app-surface-subtle border border-app-border text-xs">
          <div>
            <span className="text-app-ink-tertiary block font-mono text-[10px] uppercase">Status</span>
            <div className="mt-1">
              <ProcessingStatusBadge status={doc.status} errorMessage={doc.errorMessage} />
            </div>
          </div>
          <div>
            <span className="text-app-ink-tertiary block font-mono text-[10px] uppercase">File Size</span>
            <span className="font-medium text-app-ink mt-1 block">{formatBytes(doc.sizeBytes)}</span>
          </div>
          <div>
            <span className="text-app-ink-tertiary block font-mono text-[10px] uppercase">Pages</span>
            <span className="font-medium text-app-ink mt-1 block">{doc.pageCount || 1} pages</span>
          </div>
          <div>
            <span className="text-app-ink-tertiary block font-mono text-[10px] uppercase">Language</span>
            <span className="font-medium text-app-ink mt-1 block">{doc.detectedLanguage || 'en'}</span>
          </div>
        </div>

        {/* Content Snippet */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-app-ink">
            Extracted Content Snippet
          </label>
          <div className="p-4 rounded-lg bg-app-bg border border-app-border text-xs sm:text-sm text-app-ink leading-relaxed font-sans max-h-56 overflow-y-auto">
            {doc.extractedSnippet || (
              <p className="text-app-ink-secondary italic">
                Content is indexed into 1024-dimension multilingual vectors with HNSW cosine similarity.
              </p>
            )}
          </div>
        </div>

        {/* Technical Integrity */}
        <div className="p-3 rounded-lg border border-app-border bg-app-surface-subtle space-y-1 text-[11px] font-mono text-app-ink-tertiary">
          <div className="truncate">
            <span className="text-app-ink-secondary">SHA-256 Dedupe:</span> {doc.sha256}
          </div>
          <div className="truncate">
            <span className="text-app-ink-secondary">S3 Object Key:</span> {doc.storageKey}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-app-border">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>

          {doc.status === 'ready' && onAskDocument && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onAskDocument(doc);
                onClose();
              }}
            >
              Ask Questions on this Document
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
};

