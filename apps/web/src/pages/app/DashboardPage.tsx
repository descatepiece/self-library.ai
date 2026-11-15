import React, { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { CreateLibraryModal } from '../../components/shared/CreateLibraryModal';
import { StudyDocument } from '../../types';
import {
  MessageSquare,
  Plus,
  BookOpen,
  ArrowRight,
  Sparkles,
  FileText,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
  Layers,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, answerStyle } = useAuth();
  const { libraries, activeLibrary, setActiveLibraryId, documents } = useLibrary();
  const [, setLocation] = useLocation();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [quickQuestion, setQuickQuestion] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<string>('all');

  // Available ready documents in current active library
  const libraryDocs = documents.filter(
    (d) => (!activeLibrary || d.libraryId === activeLibrary.id) && d.status === 'ready'
  );
  const selectedDoc = libraryDocs.find((d) => d.id === selectedDocId);

  // Recently asked questions from localStorage
  const [recentQueries, setRecentQueries] = useState<
    Array<{ query: string; docId?: string; docName?: string; time: number }>
  >(() => {
    try {
      const raw = localStorage.getItem('selflib_recent_queries');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const clearRecentQueries = () => {
    localStorage.removeItem('selflib_recent_queries');
    setRecentQueries([]);
  };

  const handleAsk = (queryText: string, docId?: string) => {
    const text = queryText.trim();
    if (!text) return;
    sessionStorage.setItem('selflib_pending_query', text);
    const target = docId && docId !== 'all' ? docId : selectedDocId !== 'all' ? selectedDocId : undefined;
    if (target) {
      sessionStorage.setItem('selflib_selected_file', target);
    }
    setLocation('/app/ask');
  };

  const handleAskQuick = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(quickQuestion, selectedDocId);
  };

  // Generate dynamic, document-tailored prompts
  const getDynamicPrompts = (): string[] => {
    if (selectedDoc) {
      const cleanName = selectedDoc.filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const list: string[] = [];
      if (selectedDoc.extractedSnippet && selectedDoc.extractedSnippet.trim().length > 15) {
        const sentence = selectedDoc.extractedSnippet
          .split(/[.\n]/)
          .map((s) => s.trim())
          .filter((s) => s.length > 10 && s.length < 80 && !s.toLowerCase().includes('extracted from'))[0];
        if (sentence) {
          list.push(`Explain: "${sentence}"`);
        }
      }
      list.push(`Summary & key points of ${cleanName}`);
      list.push(`Important formulas & definitions in ${cleanName}`);
      list.push(`Top 5 exam questions from ${cleanName}`);
      return list.slice(0, 3);
    }

    if (libraryDocs.length > 0) {
      const list: string[] = [];
      libraryDocs.slice(0, 3).forEach((d) => {
        const clean = d.filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        list.push(`Summary of ${clean}`);
      });
      if (list.length < 3) {
        list.push('Key formulas & definitions across my notes');
        list.push('Important exam questions from my syllabus');
      }
      return list.slice(0, 3);
    }

    return [
      'How do I upload PDFs and start asking questions?',
      'What file formats (PDF, DOCX, PPTX) are supported?',
      'How does strict grounding prevent exam hallucinations?',
    ];
  };

  const activePrompts = getDynamicPrompts();

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* Contextual Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-app-ink-tertiary font-mono mb-1">
            {todayFormatted} • Welcome back
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-app-ink tracking-tight">
            Hello, {user?.displayName || 'Student'}
          </h1>
          <p className="text-xs text-app-ink-secondary mt-0.5">
            What would you like to revise from your notes today?
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            New Library
          </Button>
          <Link href="/app/ask">
            <Button
              variant="primary"
              size="sm"
              icon={<MessageSquare className="w-3.5 h-3.5" />}
            >
              Ask Notes
            </Button>
          </Link>
        </div>
      </div>

      {/* Prominent Quick Ask Card */}
      <div className="p-5 sm:p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 hover:border-[var(--border-strong)] transition-all space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[var(--surface-2)] text-[var(--text)] flex items-center justify-center border border-[var(--border)]">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-semibold text-[var(--text)] font-serif">Ask Your Notes</h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]">
              <ShieldCheck className="w-3 h-3 text-[var(--primary)]" />
              Strict Grounding Active
            </span>
          </div>

          {activeLibrary && (
            <div className="text-xs text-[var(--text-soft)] flex items-center gap-1.5 font-mono">
              <span>Target:</span>
              <span className="font-semibold text-[var(--text)]">{activeLibrary.name}</span>
            </div>
          )}
        </div>

        {/* Per-PDF Document Filter Pills */}
        {libraryDocs.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            <span className="text-[11px] font-mono text-[var(--text-soft)] whitespace-nowrap">File:</span>
            <button
              type="button"
              onClick={() => setSelectedDocId('all')}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                selectedDocId === 'all'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]'
                  : 'bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)] border-[var(--border)]'
              }`}
            >
              All Notes ({libraryDocs.length})
            </button>
            {libraryDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer max-w-[200px] truncate whitespace-nowrap ${
                  selectedDocId === doc.id
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]'
                    : 'bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)] border-[var(--border)]'
                }`}
                title={doc.filename}
              >
                <FileText className="w-3 h-3 shrink-0" />
                <span className="truncate">{doc.filename}</span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleAskQuick} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickQuestion}
            onChange={(e) => setQuickQuestion(e.target.value)}
            placeholder={
              selectedDoc
                ? `Ask anything from "${selectedDoc.filename}"...`
                : libraryDocs.length > 0
                ? `Ask anything from ${activeLibrary?.name || 'your notes'}...`
                : 'Upload a study note to start asking questions...'
            }
            className="flex-1 px-4 py-2.5 rounded-lg bg-[var(--surface-2)] text-sm text-[var(--text)] border border-[var(--border)] placeholder:text-[var(--text-soft)] focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
          />
          <Button type="submit" variant="primary" size="md">
            Ask Question
          </Button>
        </form>

        {/* Dynamic Quick Prompts (Tailored per PDF) */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--text-soft)]">
          <span className="text-[11px] font-mono text-[var(--text-soft)] flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[var(--primary)]" />
            {selectedDoc ? `Prompts for ${selectedDoc.filename}:` : 'Quick Prompts:'}
          </span>
          {activePrompts.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleAsk(prompt, selectedDoc?.id)}
              className="text-xs px-2.5 py-1 rounded bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] transition-colors text-[var(--text)] cursor-pointer text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Recently Asked Questions Section */}
        {recentQueries.length > 0 && (
          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-mono text-[var(--text-soft)] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Recently Asked:
            </span>
            {recentQueries.slice(0, 4).map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAsk(item.query, item.docId)}
                className="text-[11px] px-2 py-0.5 rounded bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)]/70 transition-colors text-[var(--text)] flex items-center gap-1 cursor-pointer max-w-[220px] truncate"
                title={item.query}
              >
                <span className="truncate">&quot;{item.query}&quot;</span>
                {item.docName && (
                  <span className="text-[9px] font-mono opacity-60 ml-0.5">({item.docName.slice(0, 10)})</span>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={clearRecentQueries}
              className="text-[10px] text-[var(--text-soft)] hover:text-[var(--danger)] transition-colors ml-auto flex items-center gap-0.5 cursor-pointer"
              title="Clear recent questions"
            >
              <X className="w-2.5 h-2.5" /> Clear
            </button>
          </div>
        )}
      </div>

      {/* Recent Libraries Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-app-ink flex items-center gap-2 font-serif">
            <BookOpen className="w-4 h-4 text-champagne/80" />
            My Study Libraries
          </h3>
          <Link href="/app/libraries" className="text-xs text-champagne hover:underline font-medium flex items-center gap-1">
            <span>View all ({libraries.length})</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {libraries.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5 text-champagne" />}
            title="No libraries created yet"
            description="Create your first study library to upload PDFs, PPT slides, or handwritten notes."
            actionLabel="Create Library"
            onAction={() => setIsCreateModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {libraries.map((lib) => (
              <div
                key={lib.id}
                className="p-5 rounded-xl bg-mocha-800/80 border border-champagne/15 hover:border-champagne/35 shadow-card transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-sm font-semibold text-app-ink tracking-tight font-serif">
                      {lib.name}
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-mocha-900 border border-champagne/15 text-app-ink-secondary">
                      {lib.documentCount} {lib.documentCount === 1 ? 'file' : 'files'}
                    </span>
                  </div>
                  <p className="text-xs text-app-ink-secondary line-clamp-2 mb-4 leading-relaxed">
                    {lib.description || 'No description provided.'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-champagne/15 text-xs">
                  <span className="text-[11px] font-mono text-app-ink-tertiary">
                    Updated {new Date(lib.updatedAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link href={`/app/libraries/${lib.id}`}>
                      <Button variant="secondary" size="sm">
                        Manage
                      </Button>
                    </Link>
                    <Link href="/app/ask">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveLibraryId(lib.id)}
                      >
                        Ask
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Access Grid: Mock Tests & Revision Handouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-app-surface border border-app-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-app-ink">Mock Practice Tests</span>
            <Badge variant="accent" size="sm">Auto-Scored</Badge>
          </div>
          <p className="text-xs text-app-ink-secondary leading-relaxed">
            Generate verifiable multiple-choice questions strictly from your class handouts.
          </p>
          <Link href="/app/tests">
            <Button variant="secondary" size="sm" className="w-full">
              Open Test Center
            </Button>
          </Link>
        </div>

        <div className="p-5 rounded-xl bg-app-surface border border-app-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-app-ink">Notes Studio</span>
            <Badge variant="neutral" size="sm">PDF / DOCX</Badge>
          </div>
          <p className="text-xs text-app-ink-secondary leading-relaxed">
            Create clean revision summaries, formula sheets, and flashcards in your preferred language.
          </p>
          <Link href="/app/notes">
            <Button variant="secondary" size="sm" className="w-full">
              Open Notes Studio
            </Button>
          </Link>
        </div>
      </div>

      <CreateLibraryModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

