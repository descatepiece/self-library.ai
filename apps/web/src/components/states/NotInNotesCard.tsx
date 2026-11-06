import React from 'react';
import { Search, Compass, BookOpen, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { useI18n } from '../../lib/i18n';

export interface NotInNotesCardProps {
  searchedFiles?: string[];
  onSwitchScope?: () => void;
  onExtendedMode?: () => void;
  onRephrase?: () => void;
  className?: string;
}

export const NotInNotesCard: React.FC<NotInNotesCardProps> = ({
  searchedFiles = [],
  onSwitchScope,
  onExtendedMode,
  onRephrase,
  className,
}) => {
  const { t } = useI18n();

  return (
    <div
      role="status"
      className={`p-4 sm:p-5 rounded-2xl bg-[var(--info-soft)] border border-[var(--info)]/20 text-[var(--text)] space-y-3.5 my-2 shadow-1 ${className || ''}`}
    >
      {/* Header with Search/Info Icon (Never an error icon or red) */}
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-[var(--surface)] text-[var(--info)] border border-[var(--info)]/30 flex items-center justify-center shrink-0 shadow-1">
          <Search className="w-4 h-4" />
        </div>
        <div className="space-y-1 min-w-0">
          <h4 className="text-sm font-semibold text-[var(--text)] leading-snug">
            {t('no_result.not_in_notes_title', 'Ye tumhare notes me nahi mila')}
          </h4>
          <p className="text-xs text-[var(--text-soft)] leading-relaxed">
            {t(
              'no_result.not_in_notes_desc',
              'Strict Mode on hai. Self Library sirf tumhare uploaded study material se answers deti hai, bahar se guess nahi karti.'
            )}
          </p>
        </div>
      </div>

      {/* Searched files scope badge list */}
      {searchedFiles.length > 0 && (
        <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] text-[var(--text-soft)] space-y-1">
          <span className="font-semibold text-[var(--text)] block">Searched in:</span>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {searchedFiles.map((file, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-mono text-[10px]"
              >
                {file}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Next Actions */}
      <div className="pt-1 flex flex-wrap items-center gap-2">
        {onSwitchScope && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<BookOpen className="w-3.5 h-3.5 text-[var(--primary)]" />}
            onClick={onSwitchScope}
            className="text-xs bg-[var(--surface)] border-[var(--border-strong)]"
          >
            {t('no_result.switch_scope', 'Dusri file me dekho')}
          </Button>
        )}

        {onExtendedMode && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<Compass className="w-3.5 h-3.5 text-[var(--primary)]" />}
            onClick={onExtendedMode}
            className="text-xs bg-[var(--surface)] border-[var(--border-strong)]"
          >
            {t('no_result.extended_mode', 'Notes ke bahar se poocho (Extended)')}
          </Button>
        )}

        {onRephrase && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onRephrase}
            className="text-xs text-[var(--text-soft)]"
          >
            {t('no_result.rephrase', 'Sawal badal ke poocho')}
          </Button>
        )}
      </div>
    </div>
  );
};

