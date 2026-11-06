import React, { useState } from 'react';
import { useRoute, Link, useLocation } from 'wouter';
import { motion } from 'motion/react';
import { useLibrary } from '../../context/LibraryContext';
import { UploadDropzone } from '../../components/shared/UploadDropzone';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProcessingStatusBadge } from '../../components/ui/ProcessingStatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Dialog } from '../../components/ui/Dialog';
import {
  ArrowLeft,
  MessageSquare,
  FileText,
  RotateCcw,
  Trash2,
  Eye,
  Plus,
  BookOpen,
  AlertCircle,
  HardDrive,
} from 'lucide-react';

export const LibraryDetailPage: React.FC = () => {
  const [, params] = useRoute('/app/libraries/:id');
  const [, setLocation] = useLocation();
  const libraryId = params?.id;

  const {
    libraries,
    documents,
    uploadFile,
    deleteDocument,
    retryDocument,
    setPreviewDoc,
    setActiveLibraryId,
  } = useLibrary();

  const [isUploading, setIsUploading] = useState(false);
  const [docToDelete, setDocToDelete] = useState<string | null>(null);

  const library = libraries.find((l) => l.id === libraryId);
  const libraryDocs = documents.filter((d) => d.libraryId === libraryId);

  if (!library) {
    return (
      <div className="space-y-4">
        <Link href="/app/libraries">
          <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Back to Libraries
          </Button>
        </Link>
        <EmptyState
          icon={<AlertCircle className="w-5 h-5 text-study-error" />}
          title="Library not found"
          description="The requested library may have been removed or does not exist."
          actionLabel="View All Libraries"
          onAction={() => setLocation('/app/libraries')}
        />
      </div>
    );
  }

  const handleFilesSelected = async (files: File[]) => {
    setIsUploading(true);
    for (const file of files) {
      await uploadFile(library.id, file);
    }
    setIsUploading(false);
  };

  const confirmDeleteDoc = async () => {
    if (!docToDelete) return;
    await deleteDocument(docToDelete);
    setDocToDelete(null);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-8">
      {/* Navigation & Header */}
      <div className="space-y-3">
        <Link href="/app/libraries" className="inline-flex items-center gap-1.5 text-xs text-app-ink-secondary hover:text-app-ink">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Libraries</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-semibold text-app-ink tracking-tight">
                {library.name}
              </h1>
              <Badge variant="neutral" size="sm">
                {libraryDocs.length} {libraryDocs.length === 1 ? 'file' : 'files'}
              </Badge>
            </div>
            <p className="text-xs text-app-ink-secondary max-w-2xl leading-relaxed">
              {library.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              icon={<MessageSquare className="w-3.5 h-3.5" />}
              onClick={() => {
                setActiveLibraryId(library.id);
                setLocation('/app/ask');
              }}
              disabled={libraryDocs.filter((d) => d.status === 'ready').length === 0}
            >
              Ask This Library
            </Button>
          </div>
        </div>
      </div>

      {/* Upload Dropzone */}
      <UploadDropzone
        onFilesSelected={handleFilesSelected}
        isUploading={isUploading}
      />

      {/* Documents List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-app-ink">
            Documents ({libraryDocs.length})
          </h3>
          <span className="text-xs font-mono text-app-ink-tertiary">
            Direct-to-S3 • Sandboxed OCR &amp; Chunker
          </span>
        </div>

        {libraryDocs.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title="Your library is empty"
            description="Upload your notes, slides, or handwritten photos above to start asking questions."
          />
        ) : (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] font-mono text-[var(--text-soft)] bg-[var(--surface-2)]">
                    <th className="py-2.5 px-4 font-medium">Document Name</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium">Size</th>
                    <th className="py-2.5 px-4 font-medium">Pages</th>
                    <th className="py-2.5 px-4 font-medium">Uploaded</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {libraryDocs.map((doc) => (
                    <motion.tr
                      key={doc.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.15 }}
                      className="hover:bg-[var(--surface-2)] transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-[var(--text)] flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[var(--text-soft)] shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-xs">{doc.filename}</span>
                      </td>
                      <td className="py-3 px-4">
                        <ProcessingStatusBadge status={doc.status} errorMessage={doc.errorMessage} />
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--text-soft)]">
                        {formatSize(doc.sizeBytes)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[var(--text-soft)]">
                        {doc.pageCount ? `${doc.pageCount} p.` : '-'}
                      </td>
                      <td className="py-3 px-4 font-mono text-app-ink-tertiary">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {doc.status === 'failed' && (
                            <button
                              onClick={() => retryDocument(doc.id)}
                              aria-label={`Retry processing ${doc.filename}`}
                              className="p-1.5 text-accent hover:bg-accent-light rounded transition-colors cursor-pointer"
                              title="Retry processing"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            aria-label={`Preview ${doc.filename} details`}
                            className="p-1.5 text-app-ink-secondary hover:text-app-ink hover:bg-app-surface-muted rounded transition-colors cursor-pointer"
                            title="Preview document details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDocToDelete(doc.id)}
                            aria-label={`Delete ${doc.filename}`}
                            className="p-1.5 text-app-ink-tertiary hover:text-study-error hover:bg-study-error-bg/50 rounded transition-colors cursor-pointer"
                            title="Delete document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Delete Doc Dialog */}
      <Dialog
        isOpen={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        title="Delete this document?"
        description="This will delete the file, its extracted text, and its 1024-dimension pgvector chunks. This cannot be undone."
      >
        <div className="flex items-center justify-end gap-2 pt-4">
          <Button variant="secondary" size="sm" onClick={() => setDocToDelete(null)}>
            Cancel
          </Button>
          <Button variant="destructive" size="sm" onClick={confirmDeleteDoc}>
            Confirm Deletion
          </Button>
        </div>
      </Dialog>
    </div>
  );
};

