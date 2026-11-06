import React from 'react';
import { Info, BookOpen } from 'lucide-react';

export interface NotInNotesCardProps {
  message?: string;
  suggestedTopic?: string;
  suggestedFile?: string;
}

export const NotInNotesCard: React.FC<NotInNotesCardProps> = ({
  message = 'Ye information tumhare uploaded notes me nahi mila.',
  suggestedTopic,
  suggestedFile,
}) => {
  return (
    <div className="p-4 rounded-xl bg-[var(--info-soft)] border border-[var(--info)]/25 text-[var(--text)] text-sm space-y-2.5 my-3 shadow-1">
      <div className="flex items-start gap-2.5">
        <div className="p-1.5 rounded-lg bg-[var(--info)]/15 text-[var(--info)] shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <h4 className="font-medium text-xs font-fraunces text-[var(--text)]">
            Honest Refusal (Zero-Hallucination Policy)
          </h4>
          <p className="text-xs text-[var(--text-soft)] leading-relaxed font-sans">
            {message}
          </p>
        </div>
      </div>

      {(suggestedTopic || suggestedFile) && (
        <div className="pt-2 border-t border-[var(--info)]/20 text-xs text-[var(--text-soft)] flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-[var(--info)]" />
          <span>
            Suggestion: Check{' '}
            {suggestedFile && <span className="font-mono text-[var(--text)]">{suggestedFile}</span>}
            {suggestedTopic && <span> topic &ldquo;{suggestedTopic}&rdquo;</span>}
          </span>
        </div>
      )}
    </div>
  );
};

