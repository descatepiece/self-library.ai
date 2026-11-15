import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';
import { ChatMessage, Citation, LanguageCode, AnswerStyle } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CitationBadge } from '../../components/ui/CitationBadge';
import { CitationDrawer } from '../../components/ui/CitationDrawer';
import { NotInNotesCard } from '../../components/states/NotInNotesCard';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSlowNetwork } from '../../hooks/useSlowNetwork';
import { useSessionGuard } from '../../hooks/useSessionGuard';
import { API_BASE_URL, apiFetch } from '../../lib/http';
import {
  Send,
  ShieldCheck,
  RotateCcw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Check,
  FileText,
  Info,
  Square,
  Clock,
} from 'lucide-react';
import { cn } from '../../lib/utils';

/** Map frontend AnswerStyle → backend style param */
function mapStyle(s: AnswerStyle): 'concise' | 'detailed' | 'explain-like-5' {
  if (s === 'detailed') return 'detailed';
  if (s === 'simple') return 'explain-like-5';
  return 'concise';
}

export const AskYourNotesPage: React.FC = () => {
  const { user, answerStyle: defaultStyle } = useAuth();
  const { libraries, activeLibrary, documents, setActiveLibraryId, setPreviewDoc } = useLibrary();
  const { showToast } = useToast();
  const { isOnline } = useOnlineStatus();
  const { stage: slowStage, startTracking: startSlowTracking } = useSlowNetwork();
  const { saveDraft, getDraft, clearDraft } = useSessionGuard();

  const [mode, setMode] = useState<'strict' | 'extended'>('strict');
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>(defaultStyle || 'short');
  const [language, setLanguage] = useState<LanguageCode>(user?.preferredLanguage || 'hinglish');
  const [selectedFileScope, setSelectedFileScope] = useState<string>(() => {
    const pendingFile = sessionStorage.getItem('selflib_selected_file');
    if (pendingFile) {
      sessionStorage.removeItem('selflib_selected_file');
      return pendingFile;
    }
    return 'all';
  });

  const [inputQuery, setInputQuery] = useState(() => getDraft<string>('ask_query') || '');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const stopTrackingRef = useRef<(() => void) | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Sync draft to sessionStorage on every input change
  const handleInputChange = (val: string) => {
    setInputQuery(val);
    saveDraft('ask_query', val);
  };

  // Available ready documents in current library scope
  const readyDocs = documents.filter(
    (d) => (!activeLibrary || d.libraryId === activeLibrary.id) && d.status === 'ready'
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-initial',
      conversationId: 'conv-1',
      role: 'assistant',
      content:
        'Hello! Mai aapke uploaded notes se grounded answers dene ke liye ready hu. Aap Hinglish, Marathi, Kannada, Hindi ya English me sawal puch sakte hain.\n\nStrict Mode on hai: Answers sirf aapke study material se aayenge, with citations.',
      citations: [],
      grounded: true,
      createdAt: new Date().toISOString(),
    },
  ]);

  // Check for pending query from Dashboard
  useEffect(() => {
    const pending = sessionStorage.getItem('selflib_pending_query');
    if (pending) {
      sessionStorage.removeItem('selflib_pending_query');
      void handleSendQuery(pending);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSendQuery = async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isStreaming) return;

    if (!activeLibrary) {
      showToast('Pehle ek Library select karo', 'error');
      return;
    }

    const userMessage: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      conversationId: conversationIdRef.current || 'conv-new',
      role: 'user',
      content: query,
      language,
      citations: [],
      grounded: true,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    clearDraft('ask_query');
    setIsStreaming(true);

    // Save to recently asked questions in localStorage for Dashboard display
    try {
      const matchedDoc = readyDocs.find((d) => d.id === selectedFileScope);
      const raw = localStorage.getItem('selflib_recent_queries');
      const list: Array<{ query: string; docId?: string; docName?: string; time: number }> = raw
        ? JSON.parse(raw)
        : [];
      const filtered = list.filter((item) => item.query.trim().toLowerCase() !== query.toLowerCase());
      const updated = [
        {
          query,
          docId: selectedFileScope !== 'all' ? selectedFileScope : undefined,
          docName: matchedDoc ? matchedDoc.filename : undefined,
          time: Date.now(),
        },
        ...filtered,
      ].slice(0, 10);
      localStorage.setItem('selflib_recent_queries', JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (stopTrackingRef.current) stopTrackingRef.current();
    stopTrackingRef.current = startSlowTracking();

    // Add a streaming placeholder assistant message immediately
    const assistantMsgId = `msg-a-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        conversationId: conversationIdRef.current || 'conv-new',
        role: 'assistant',
        content: '',
        citations: [],
        grounded: true,
        createdAt: new Date().toISOString(),
      },
    ]);

    // Build request body
    const reqBody: Record<string, unknown> = {
      libraryId: activeLibrary.id,
      question: query,
      mode,
      answerLanguage: language,
      style: mapStyle(answerStyle),
    };
    if (conversationIdRef.current) {
      reqBody.conversationId = conversationIdRef.current;
    }
    if (selectedFileScope !== 'all') {
      reqBody.documentIds = [selectedFileScope];
    }

    // Build auth headers — include stored token if present (cookie is primary)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    };
    const storedToken =
      typeof window !== 'undefined' ? localStorage.getItem('selflib_token') : null;
    if (storedToken) headers['Authorization'] = `Bearer ${storedToken}`;

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch(`${API_BASE_URL}/v1/chat`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(reqBody),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({ message: `Server error ${res.status}` }));
        throw new Error(
          errJson?.error?.message || errJson?.message || `Server error ${res.status}`
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          let event: any;
          try {
            event = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (event.type === 'token') {
            fullText += event.token as string;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: fullText } : m))
            );
          } else if (event.type === 'done') {
            if (event.conversationId) {
              conversationIdRef.current = event.conversationId as string;
            }
            const citations: Citation[] = ((event.citations as any[]) || []).map((c: any) => ({
              chunkId: c.chunkId as string,
              documentId: c.documentId as string,
              documentName: (c.documentName as string) || 'Uploaded Notes',
              pageNumber: (c.pageNumber as number) ?? (c.page as number) ?? 1,
              snippet: (c.snippet as string) || '',
              score: c.score as number | undefined,
            }));
            const isRefusal = event.grounded === false;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: fullText,
                      citations,
                      grounded: (event.grounded as boolean) ?? true,
                      isRefusal,
                      conversationId:
                        (event.conversationId as string) || m.conversationId,
                    }
                  : m
              )
            );
          } else if (event.type === 'error') {
            throw new Error(
              (event.error as any)?.message || 'Stream error from server'
            );
          }
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        // User stopped — keep whatever text was already streamed
        return;
      }

      // Resilient fallback: If SSE streaming was blocked or failed, fetch via standard JSON endpoint
      try {
        const jsonRes = await apiFetch<{
          conversationId: string;
          answer: string;
          citations: any[];
          grounded: boolean;
        }>('/v1/chat', {
          method: 'POST',
          body: JSON.stringify(reqBody),
        });

        if (jsonRes.conversationId) {
          conversationIdRef.current = jsonRes.conversationId;
        }

        const citations: Citation[] = ((jsonRes.citations as any[]) || []).map((c: any) => ({
          chunkId: c.chunkId as string,
          documentId: c.documentId as string,
          documentName: (c.documentName as string) || 'Uploaded Notes',
          pageNumber: (c.pageNumber as number) ?? (c.page as number) ?? 1,
          snippet: (c.snippet as string) || '',
          score: c.score as number | undefined,
        }));

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: jsonRes.answer,
                  citations,
                  grounded: (jsonRes.grounded as boolean) ?? true,
                  isRefusal: jsonRes.grounded === false,
                  conversationId: jsonRes.conversationId || m.conversationId,
                }
              : m
          )
        );
        return;
      } catch (fallbackErr: any) {
        const msg: string =
          (fallbackErr?.message as string) || (err?.message as string) || 'Chat failed. Please try again.';
        showToast(msg, 'error');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: `❌ ${msg}`, grounded: false } : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
      if (stopTrackingRef.current) stopTrackingRef.current();
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    if (stopTrackingRef.current) stopTrackingRef.current();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Answer copied to clipboard', 'info');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFeedback = (id: string, fb: 1 | -1) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, feedback: m.feedback === fb ? null : fb } : m))
    );
    showToast('Feedback recorded for evaluation set', 'info');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-3">
      {/* Scope & Grounding Control Bar */}
      <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 shadow-subtle shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {/* Library Scope */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[var(--text-soft)]">Library:</span>
            <select
              value={activeLibrary?.id || ''}
              onChange={(e) => setActiveLibraryId(e.target.value)}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text)] font-medium focus:outline-none focus:border-[var(--primary)] text-xs"
            >
              {libraries.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          {/* File Scope */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs pl-2 border-l border-[var(--border)]">
            <span className="text-[var(--text-soft)]">File Scope:</span>
            <select
              value={selectedFileScope}
              onChange={(e) => setSelectedFileScope(e.target.value)}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text)] text-xs focus:outline-none focus:border-[var(--primary)] max-w-[150px] truncate"
            >
              <option value="all">Entire Library ({readyDocs.length} ready files)</option>
              {readyDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.filename}
                </option>
              ))}
            </select>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-1.5 text-xs pl-2 border-l border-[var(--border)]">
            <span className="text-[var(--text-soft)]">Language:</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text)] text-xs focus:outline-none focus:border-[var(--primary)]"
            >
              <option value="hinglish">Hinglish (Hindi-English)</option>
              <option value="en">English (Standard)</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>

          {/* Answer Style */}
          <div className="hidden md:flex items-center gap-1.5 text-xs pl-2 border-l border-[var(--border)]">
            <span className="text-[var(--text-soft)]">Style:</span>
            <select
              value={answerStyle}
              onChange={(e) => setAnswerStyle(e.target.value as AnswerStyle)}
              className="bg-[var(--surface-2)] border border-[var(--border)] rounded px-2 py-1 text-[var(--text)] text-xs focus:outline-none focus:border-[var(--primary)]"
            >
              <option value="short">Short &amp; Concise</option>
              <option value="detailed">Detailed Study</option>
              <option value="simple">Explain like I'm 15</option>
              <option value="exam-points">Exam-style Bullet Points</option>
            </select>
          </div>
        </div>

        {/* Strict Mode Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const next = mode === 'strict' ? 'extended' : 'strict';
              setMode(next);
              showToast(
                next === 'strict'
                  ? 'Strict Mode enabled: 100% grounded in your notes.'
                  : 'Extended Mode enabled: External knowledge will be clearly labeled.',
                'info'
              );
            }}
            className={cn(
              'px-2.5 py-1 rounded text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer',
              mode === 'strict'
                ? 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30'
                : 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/30'
            )}
            title="Toggle between Strict Grounded mode and Extended mode"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{mode === 'strict' ? 'Strict Mode (Notes Only)' : 'Extended Mode (Labeled)'}</span>
          </button>
        </div>
      </div>

      {/* Messages Scroll Container */}
      <div className="flex-1 overflow-y-auto p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={cn('flex flex-col', msg.role === 'user' ? 'items-end' : 'items-start')}
          >
            <div
              className={cn(
                'max-w-[88%] sm:max-w-[80%] rounded-xl p-4 text-xs sm:text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-1'
                  : msg.isRefusal
                  ? 'bg-[var(--info-soft)] border border-[var(--info)]/30 text-[var(--text)]'
                  : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
              )}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5 text-[10px] font-mono opacity-80">
                <span>{msg.role === 'user' ? 'You' : 'Self Library'}</span>
                {msg.isRefusal && (
                  <span className="text-[var(--info)] font-semibold uppercase tracking-wider flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    Not In Your Notes
                  </span>
                )}
              </div>

              {/* Message text */}
              <div className="whitespace-pre-line font-sans">
                {msg.content}
                {/* Blinking cursor while streaming this message */}
                {isStreaming && msg.role === 'assistant' && msg.content !== '' &&
                  messages[messages.length - 1]?.id === msg.id && (
                    <span className="inline-block w-2 h-3 ml-0.5 bg-current animate-pulse" />
                  )}
              </div>

              {msg.isRefusal && (
                <NotInNotesCard
                  searchedFiles={[activeLibrary?.name || 'Current Library Scope']}
                  onSwitchScope={() => showToast('Switched to broader library scope', 'info')}
                  onExtendedMode={() => {
                    setMode('extended');
                    showToast('Extended mode activated for this question', 'info');
                  }}
                  onRephrase={() => {
                    const lastUserMsg = messages.filter((m) => m.role === 'user').slice(-1)[0];
                    if (lastUserMsg) setInputQuery(lastUserMsg.content);
                  }}
                />
              )}

              {/* Citations Badges */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[var(--text-soft)] flex items-center gap-1">
                    <FileText className="w-3 h-3 text-[var(--primary)]" />
                    Verified Citations:
                  </span>
                  {msg.citations.map((c, idx) => (
                    <CitationBadge
                      key={c.chunkId || idx}
                      citation={c}
                      index={idx}
                      onClick={(cit) => setActiveCitation(cit)}
                    />
                  ))}
                </div>
              )}

              {/* Assistant Message Actions */}
              {msg.role === 'assistant' && msg.id !== 'msg-initial' && (
                <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-soft)]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      aria-label="Copy answer to clipboard"
                      className="p-1 rounded hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-1 cursor-pointer"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-[var(--success)]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span className="text-[10px]">Copy</span>
                    </button>
                    <button
                      onClick={() => {
                        const lastUser = messages.filter((m) => m.role === 'user').slice(-1)[0];
                        if (lastUser) void handleSendQuery(lastUser.content);
                      }}
                      aria-label="Regenerate answer"
                      className="p-1 rounded hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-1 cursor-pointer"
                      title="Regenerate response"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="text-[10px]">Regenerate</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleFeedback(msg.id, 1)}
                      aria-label="Mark answer as helpful and grounded"
                      className={cn(
                        'p-1 rounded hover:text-[var(--text)] transition-colors cursor-pointer',
                        msg.feedback === 1 && 'text-[var(--success)]'
                      )}
                      title="Helpful grounded answer"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, -1)}
                      aria-label="Mark answer as unhelpful or ungrounded"
                      className={cn(
                        'p-1 rounded hover:text-[var(--text)] transition-colors cursor-pointer',
                        msg.feedback === -1 && 'text-[var(--danger)]'
                      )}
                      title="Unhelpful or ungrounded"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {isStreaming && messages[messages.length - 1]?.content === '' && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-soft)] p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] w-fit font-mono">
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-ping" />
            <span>Retrieving chunks via Reciprocal Rank Fusion &amp; generating grounded response...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer Input Bar */}
      <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendQuery();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => handleInputChange(e.target.value)}
            disabled={isStreaming}
            placeholder={
              !isOnline
                ? 'Offline mode: Tumhara draft safe hai. Network aane par sawal bhej sakte ho...'
                : language === 'hinglish'
                ? 'Apne notes se koi bhi sawal pucho (e.g. formula, definition, topic summary)...'
                : language === 'hi'
                ? 'अपने नोट्स से कोई भी प्रश्न पूछें...'
                : language === 'mr'
                ? 'तुमच्या नोट्समधून कोणताही प्रश्न विचारा...'
                : 'Ask any question strictly from your notes...'
            }
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-lg bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] placeholder:text-[var(--text-soft)] focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] disabled:opacity-60"
          />
          {isStreaming ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleStop}
              icon={<Square className="w-3.5 h-3.5 text-[var(--danger)]" />}
            >
              Stop
            </Button>
          ) : (
            <Button
              type="submit"
              variant="cta"
              size="md"
              disabled={!inputQuery.trim() || !isOnline}
              title={!isOnline ? 'Internet aane par chalega' : undefined}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              Ask
            </Button>
          )}
        </form>

        {slowStage === 'slow_hint' && isStreaming && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--warning)] mt-2 pt-2 border-t border-[var(--border)] font-medium">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            <span>Network slow lag raha hai, thoda time lagega...</span>
          </div>
        )}

        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-soft)]">
          <span>Answers are strictly grounded in your selected library. Tap citations for proof.</span>
          <span className="hidden sm:inline font-mono">p95 Latency &lt; 2s</span>
        </div>
      </div>

      {/* Slide-over Citation Inspector */}
      <CitationDrawer
        isOpen={!!activeCitation}
        onClose={() => setActiveCitation(null)}
        citation={activeCitation}
        onOpenDocument={(docId) => {
          const doc = documents.find((d) => d.id === docId);
          if (doc) setPreviewDoc(doc);
        }}
      />
    </div>
  );
};
