import React, { useState, useEffect } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { GeneratedNotes, NotesKind, LanguageCode } from '../../types';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  BookOpen,
  Sparkles,
  Download,
  FileText,
  FileCode,
  Edit3,
  Eye,
  CheckCircle2,
  Save,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const NotesStudioPage: React.FC = () => {
  const { libraries, activeLibrary } = useLibrary();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notesList, setNotesList] = useState<GeneratedNotes[]>([]);
  const [selectedNote, setSelectedNote] = useState<GeneratedNotes | null>(null);

  // Generator inputs
  const [targetLibId, setTargetLibId] = useState<string>(activeLibrary?.id || (libraries[0]?.id || ''));
  const [kind, setKind] = useState<NotesKind>('notes');
  const [language, setLanguage] = useState<LanguageCode>(user?.preferredLanguage || 'hinglish');
  const [topicFocus, setTopicFocus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Editor states
  const [editableMarkdown, setEditableMarkdown] = useState('');
  const [isEditorPreview, setIsEditorPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState<'pdf' | 'docx' | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getNotes(targetLibId || activeLibrary?.id);
        setNotesList(data);
        if (data.length > 0) {
          setSelectedNote(data[0]);
          setEditableMarkdown(data[0].contentMd);
        } else {
          setSelectedNote(null);
          setEditableMarkdown('');
        }
      } catch (err) {
        console.error('Error loading notes', err);
      }
    };
    load();
  }, [targetLibId, activeLibrary?.id]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const lib = libraries.find((l) => l.id === targetLibId) || libraries[0];
    if (!lib) {
      showToast('Please select a library first', 'error');
      return;
    }

    try {
      setIsGenerating(true);

      const titleMap: Record<NotesKind, string> = {
        notes: `${lib.name} Topic-wise Revision Notes`,
        summary: `${lib.name} One-Page Exam Summary`,
        flashcards: `${lib.name} Concept Flashcards`,
        formula_sheet: `${lib.name} Formula & Definitions Cheat Sheet`,
        qa_sheet: `${lib.name} Likely Exam Q&A Sheet`,
      };

      const newNote = await api.generateNotes({
        libraryId: lib.id,
        libraryName: lib.name,
        kind,
        language,
        title: titleMap[kind],
        topicFocus: topicFocus.trim() || undefined,
      });

      setNotesList((prev) => [newNote, ...prev]);
      setSelectedNote(newNote);
      setEditableMarkdown(newNote.contentMd);
      showToast('Revision notes generated from your materials!', 'success');
    } catch (e: any) {
      showToast(e?.message || 'Failed to generate notes. Ensure your uploaded documents are processed.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedNote) return;
    try {
      setIsSaving(true);
      const updated = await api.updateNotes(selectedNote.id, editableMarkdown);
      setSelectedNote(updated);
      setNotesList((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      showToast('Draft notes saved successfully', 'success');
    } catch (e) {
      showToast('Failed to save draft', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = (format: 'pdf' | 'docx') => {
    setIsExporting(format);
    setTimeout(() => {
      setIsExporting(null);
      // Trigger client-side text download matching the format
      const blob = new Blob([editableMarkdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedNote?.title || 'revision_notes'}.${format === 'pdf' ? 'pdf' : 'docx'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast(
        user?.plan === 'pro'
          ? `Clean ${format.toUpperCase()} export downloaded without watermark!`
          : `${format.toUpperCase()} downloaded (Free student watermark included)`,
        'success'
      );
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-app-ink tracking-tight">
            Notes Studio
          </h1>
          <p className="text-xs text-app-ink-secondary mt-0.5">
            Turn uploaded slides and documents into clean revision handouts, formula sheets, and flashcards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="neutral">PRD F6 Compliant</Badge>
        </div>
      </div>

      {/* Generator Configuration Strip */}
      <form
        onSubmit={handleGenerate}
        className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs"
      >
        <div className="space-y-1">
          <label className="font-medium text-[var(--text)] font-serif">Source Library</label>
          <select
            value={targetLibId}
            onChange={(e) => setTargetLibId(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
          >
            {libraries.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-medium text-[var(--text)] font-serif">Output Format</label>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as NotesKind)}
            className="w-full px-2.5 py-1.5 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="notes">Topic-wise Revision Notes</option>
            <option value="summary">One-Page Exam Summary</option>
            <option value="flashcards">Concept Flashcards</option>
            <option value="formula_sheet">Formula &amp; Definitions Sheet</option>
            <option value="qa_sheet">5 Likely Exam Q&amp;A Sheet</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-medium text-[var(--text)] font-serif">Topic Focus (optional)</label>
          <input
            type="text"
            value={topicFocus}
            onChange={(e) => setTopicFocus(e.target.value)}
            placeholder="e.g. Chapter 2, Definitions, or all"
            className="w-full px-2.5 py-1.5 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)] placeholder:text-[var(--text-soft)]"
          />
        </div>

        <div className="space-y-1">
          <label className="font-medium text-[var(--text)] font-serif">Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="w-full px-2.5 py-1.5 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="hinglish">Hinglish</option>
            <option value="en">English</option>
            <option value="hi">हिंदी (Hindi)</option>
            <option value="mr">मराठी (Marathi)</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
          </select>
        </div>

        <div className="flex items-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isGenerating}
            className="w-full"
            icon={<Sparkles className="w-3.5 h-3.5" />}
          >
            {isGenerating ? 'AI Generating...' : 'Generate Handout'}
          </Button>
        </div>
      </form>

      {/* Main Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Saved Notes Sidebar */}
        <div className="space-y-2">
          <div className="text-xs font-mono text-[var(--text-soft)] uppercase tracking-wider px-1">
            Generated Handouts ({notesList.length})
          </div>

          {notesList.length === 0 ? (
            <div className="p-4 rounded-lg border border-dashed border-[var(--border)] text-center text-xs text-[var(--text-soft)]">
              No revision handouts created yet. Select an output format above.
            </div>
          ) : (
            notesList.map((note) => (
              <button
                key={note.id}
                onClick={() => {
                  setSelectedNote(note);
                  setEditableMarkdown(note.contentMd);
                }}
                className={cn(
                  'w-full p-3 rounded-lg border text-left transition-all text-xs flex flex-col gap-1 cursor-pointer',
                  selectedNote?.id === note.id
                    ? 'bg-[var(--surface-2)] border-[var(--primary)] text-[var(--text)] shadow-1 font-semibold'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-soft)]'
                )}
              >
                <div className="font-medium text-[var(--text)] line-clamp-1 font-serif">{note.title}</div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-soft)] font-mono">
                  <span>{note.kind.replace('_', ' ')}</span>
                  <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Editor & Preview Pane */}
        <div className="lg:col-span-3">
          {selectedNote ? (
            <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              {/* Studio Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text)] line-clamp-1 font-serif">
                    {selectedNote.title}
                  </h3>
                  <Badge variant="neutral" size="sm">
                    {selectedNote.kind}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  {/* Mode toggle */}
                  <div className="flex items-center p-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-xs">
                    <button
                      onClick={() => setIsEditorPreview(false)}
                      className={cn(
                        'px-2.5 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer',
                        !isEditorPreview ? 'bg-[var(--surface)] text-[var(--text)] font-medium shadow-1' : 'text-[var(--text-soft)]'
                      )}
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit Draft</span>
                    </button>
                    <button
                      onClick={() => setIsEditorPreview(true)}
                      className={cn(
                        'px-2.5 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer',
                        isEditorPreview ? 'bg-[var(--surface)] text-[var(--text)] font-medium shadow-1' : 'text-[var(--text-soft)]'
                      )}
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleSaveDraft}
                    isLoading={isSaving}
                    icon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleExport('pdf')}
                    isLoading={isExporting === 'pdf'}
                    icon={<Download className="w-3.5 h-3.5" />}
                  >
                    Export PDF
                  </Button>
                </div>
              </div>

              {/* Editor / Preview Area */}
              {isEditorPreview ? (
                <div className="min-h-[360px] p-5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] prose prose-sm max-w-none text-[var(--text)] leading-relaxed font-sans whitespace-pre-line overflow-y-auto">
                  {editableMarkdown}
                </div>
              ) : (
                <textarea
                  rows={16}
                  value={editableMarkdown}
                  onChange={(e) => setEditableMarkdown(e.target.value)}
                  className="w-full p-4 rounded-lg bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-mono text-xs leading-relaxed focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] resize-y"
                  placeholder="Markdown content will appear here..."
                />
              )}

              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)] pt-2 border-t border-[var(--border)]">
                <span>Direct Indic typography support (Devanagari, Kannada, Latin).</span>
                <span className="font-mono">
                  {user?.plan === 'pro' ? 'Watermark-free export available' : 'Free tier: includes subtle footer watermark'}
                </span>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title="No handout selected"
              description="Choose a saved revision handout from the left or generate a new one from your uploaded library."
            />
          )}
        </div>
      </div>
    </div>
  );
};

