import React from 'react';
import { DocumentStatus } from '../../types';
import { Badge } from './Badge';
import { CheckCircle2, AlertCircle, Loader2, UploadCloud, ShieldAlert } from 'lucide-react';

export interface ProcessingStatusBadgeProps {
  status: DocumentStatus;
  errorMessage?: string;
  className?: string;
}

export const ProcessingStatusBadge: React.FC<ProcessingStatusBadgeProps> = ({
  status,
  errorMessage,
  className,
}) => {
  switch (status) {
    case 'ready':
      return (
        <Badge
          variant="success"
          icon={<CheckCircle2 className="w-3 h-3" />}
          className={className}
        >
          Ready
        </Badge>
      );
    case 'processing':
      return (
        <Badge
          variant="accent"
          icon={<Loader2 className="w-3 h-3 animate-spin" />}
          className={className}
        >
          Processing
        </Badge>
      );
    case 'scanning':
      return (
        <Badge
          variant="warning"
          icon={<Loader2 className="w-3 h-3 animate-spin" />}
          className={className}
        >
          Scanning (ClamAV)
        </Badge>
      );
    case 'uploaded':
      return (
        <Badge
          variant="neutral"
          icon={<UploadCloud className="w-3 h-3" />}
          className={className}
        >
          Uploaded
        </Badge>
      );
    case 'failed':
      return (
        <Badge
          variant="error"
          icon={<AlertCircle className="w-3 h-3" />}
          className={className}
          title={errorMessage || 'Processing failed'}
        >
          Failed
        </Badge>
      );
    case 'rejected':
      return (
        <Badge
          variant="error"
          icon={<ShieldAlert className="w-3 h-3" />}
          className={className}
          title={errorMessage || 'Rejected by malware scanner'}
        >
          Rejected
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

