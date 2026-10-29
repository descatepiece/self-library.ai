import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

export interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  isUploading?: boolean;
  className?: string;
}

const ALLOWED_EXTENSIONS = ['.pdf', '.pptx', '.docx', '.txt', '.md', '.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB from PRD

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onFilesSelected,
  isUploading = false,
  className,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndProcess = (fileList: FileList | File[]) => {
    setValidationError(null);
    const valid: File[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();

      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        setValidationError(`"${file.name}" is in an unsupported format. Please upload PDF, PPTX, DOCX, TXT, or image files.`);
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setValidationError(`"${file.name}" is larger than the 20 MB limit. Please upload a smaller file or split it.`);
        return;
      }

      valid.push(file);
    }

    if (valid.length > 0) {
      onFilesSelected(valid);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcess(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcess(e.target.files);
      e.target.value = ''; // Reset for re-selection
    }
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={cn(
          'p-8 rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center',
          isDragOver
            ? 'border-champagne bg-champagne/15 shadow-[0_0_20px_rgba(244,217,160,0.15)]'
            : 'border-champagne/25 bg-mocha-900/60 hover:bg-mocha-800/80 hover:border-champagne/45',
          isUploading && 'opacity-60 cursor-not-allowed'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.pptx,.docx,.txt,.md,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          className="hidden"
          disabled={isUploading}
        />

        <div className="w-10 h-10 rounded-full bg-champagne/15 text-champagne border border-champagne/30 flex items-center justify-center mb-3 shadow-subtle">
          <UploadCloud className="w-5 h-5" />
        </div>

        <h4 className="text-sm font-semibold text-app-ink mb-1 font-serif">
          Upload your notes
        </h4>
        <p className="text-xs text-app-ink-secondary max-w-sm mb-3">
          Drag &amp; drop PDFs, PPT slides, lecture handouts, or scanned handwritten notes.
        </p>

        <div className="text-[11px] font-mono text-app-ink-tertiary">
          PDF, PPTX, DOCX, TXT, Images • Max 20 MB per file
        </div>
      </div>

      {validationError && (
        <div className="p-2.5 rounded-md bg-study-error-bg text-study-error border border-study-error-border text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
};

