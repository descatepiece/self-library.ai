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
import {
  Send,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Check,
  AlertCircle,
  FileText,
  Info,
  Layers,
  ChevronDown,
  Square,
  Clock,
} from 'lucide-react';
import { cn } from '../../lib/utils';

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
  const [selectedFileScope, setSelectedFileScope] = useState<string>('all');

  const [inputQuery, setInputQuery] = useState(() => getDraft<string>('ask_query') || '');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const stopTrackingRef = useRef<(() => void) | null>(null);

  // Sync draft to sessionStorage on every input change
  const handleInputChange = (val: string) => {
    setInputQuery(val);
    saveDraft('ask_query', val);
  };

  // Available ready documents in current library scope
  const readyDocs = documents.filter(
    (d) => (!activeLibrary || d.libraryId === activeLibrary.id) && d.status === 'ready'
  );

  // Sample initial conversational history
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
      handleSendQuery(pending);
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSendQuery = (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      conversationId: 'conv-1',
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

    if (stopTrackingRef.current) stopTrackingRef.current();
    stopTrackingRef.current = startSlowTracking();

    const queryLower = query.toLowerCase();

    // Check for out-of-scope queries (e.g. general trivia, cricket, movies)
    const isOutOfScope =
      queryLower.includes('cricket') ||
      queryLower.includes('movie') ||
      queryLower.includes('weather') ||
      queryLower.includes('capital of') ||
      queryLower.includes('president of') ||
      queryLower.includes('ipl');

    const isHookeQuery = queryLower.includes('hooke') || queryLower.includes('elastic') || queryLower.includes('young');
    const isPoissonQuery = queryLower.includes('poisson') || queryLower.includes('ratio');
    const isHistoryQuery = queryLower.includes('curzon') || queryLower.includes('partition') || queryLower.includes('bengal') || queryLower.includes('swadeshi');

    setTimeout(() => {
      let botResponse: ChatMessage;

      if (isOutOfScope) {
        if (mode === 'strict') {
          // PROMPTS.md strict refusal rule
          botResponse = {
            id: `msg-${Date.now() + 1}`,
            conversationId: 'conv-1',
            role: 'assistant',
            content:
              language === 'hinglish'
                ? 'Ye answer aapke uploaded notes me nahi mila.\n\nStrict Mode on hai taaki exams ke time koi bahar ki galat information na aaye. Aap kisi related topic ke baare me puch sakte hain ya check karein ki kya ye topic kisi doosri uploaded file me hai.'
                : language === 'hi'
                ? 'यह उत्तर आपके अपलोड किए गए नोट्स में नहीं मिला।\n\nसख्त मोड (Strict Mode) चालू है: परीक्षा में गलत उत्तरों से बचने के लिए बाहर का ज्ञान अवरुद्ध है। कृपया किसी संबंधित विषय पर पूछें।'
                : language === 'mr'
                ? 'हे उत्तर तुमच्या अपलोड केलेल्या नोट्समध्ये सापडले नाही.\n\nकठोर मोड चालू असल्यामुळे बाहेरील माहिती ब्लॉक केली आहे. कृपया संबंधित विषयाबद्दल विचारा.'
                : language === 'kn'
                ? 'ಈ ಮಾಹಿತಿಯು ನಿಮ್ಮ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ನೋಟ್ಸ್‌ಗಳಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ. ಪರೀಕ್ಷಾ ಸುರಕ್ಷತೆಗಾಗಿ ಹೊರಗಿನ ಮಾಹಿತಿಯನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಸಂಬಂಧಿತ ಪ್ರಶ್ನೆ ಕೇಳಿ.'
                : 'I couldn\'t find that answer in your notes.\n\nStrict Mode is active: external knowledge is refused to prevent exam hallucination. Try asking about a related topic or check if the concept is in another uploaded document.',
            citations: [],
            grounded: false,
            isRefusal: true,
            createdAt: new Date().toISOString(),
          };
        } else {
          botResponse = {
            id: `msg-${Date.now() + 1}`,
            conversationId: 'conv-1',
            role: 'assistant',
            content:
              'Notes ke bahar se (not from your notes):\nThis topic was not located in your notes, but general information indicates that this falls outside your current study curriculum.',
            citations: [],
            grounded: false,
            isRefusal: false,
            createdAt: new Date().toISOString(),
          };
        }
      } else if (isHookeQuery) {
        const citation1: Citation = {
          chunkId: 'chunk-1',
          documentId: 'doc-1',
          documentName: 'Physics_Sem3_Elasticity.pdf',
          pageNumber: 14,
          snippet:
            'Hooke’s Law states that within elastic limits, stress is directly proportional to strain (σ = E · ε), where E is Young’s Modulus of elasticity.',
          score: 0.92,
        };

        const answerText =
          language === 'hinglish'
            ? 'Notes ke page 14 ke mutabiq, Hooke’s Law state karta hai ki elastic limits ke andar stress is directly proportional to strain:' +
              '\n\n$$\\sigma = E \\cdot \\varepsilon$$\n\n' +
              'Yahan:\n' +
              '• $\\sigma$ = Stress (प्रतिबल)\n' +
              '• $\\varepsilon$ = Strain (विकृति)\n' +
              '• $E$ = Young’s Modulus of Elasticity jo material ki tensile stiffness represent karta hai.'
            : language === 'hi'
            ? 'नोट्स के पृष्ठ 14 के अनुसार, प्रत्यास्थता सीमा के भीतर प्रतिबल विकृति के समानुपाती होता है (σ = E · ε)। यहाँ E यंग प्रत्यास्थता गुणांक है जो पदार्थ की कठोरता को मापता है।'
            : language === 'mr'
            ? 'नोट्समधील पृष्ठ 14 नुसार, लवचिकतेच्या मर्यादेत स्ट्रेस हा स्ट्रेनच्या थेट प्रमाणात असतो (σ = E · ε). E हा Young’s Modulus दर्शवतो.'
            : 'According to your notes (page 14), Hooke’s Law states that within elastic limits, stress is directly proportional to strain (σ = E · ε), where E represents Young’s Modulus of elasticity.';

        botResponse = {
          id: `msg-${Date.now() + 1}`,
          conversationId: 'conv-1',
          role: 'assistant',
          content: answerText,
          citations: [citation1],
          grounded: true,
          createdAt: new Date().toISOString(),
        };
      } else if (isPoissonQuery) {
        const citation2: Citation = {
          chunkId: 'chunk-2',
          documentId: 'doc-2',
          documentName: 'Material_Constants_Handwritten.png',
          pageNumber: 1,
          snippet:
            'Poisson’s ratio (ν) = Lateral Strain / Longitudinal Strain. For standard engineering metals, ν typically ranges between 0.25 and 0.35.',
          score: 0.88,
        };

        botResponse = {
          id: `msg-${Date.now() + 1}`,
          conversationId: 'conv-1',
          role: 'assistant',
          content:
            language === 'hinglish'
              ? 'Aapke handwritten notes ke mutabiq:\n\nPoisson’s Ratio (ν) lateral strain aur longitudinal strain ka ratio hota hai. Standard engineering metals ke liye iski value aam taur par **0.25 se 0.35** ke beech hoti hai.'
              : 'According to your handwritten notes, Poisson’s Ratio (ν) is the ratio of lateral strain to longitudinal strain. For engineering metals, it typically ranges between 0.25 and 0.35.',
          citations: [citation2],
          grounded: true,
          createdAt: new Date().toISOString(),
        };
      } else if (isHistoryQuery) {
        const citation3: Citation = {
          chunkId: 'chunk-3',
          documentId: 'doc-3',
          documentName: 'Swadeshi_Movement_1905.docx',
          pageNumber: 12,
          snippet:
            'Lord Curzon issued the order dividing the province of Bengal on 19 July 1905. It formally took effect on 16 October 1905 as a day of national mourning.',
          score: 0.94,
        };

        botResponse = {
          id: `msg-${Date.now() + 1}`,
          conversationId: 'conv-1',
          role: 'assistant',
          content:
            language === 'hinglish'
              ? 'UPSC History notes ke page 12 ke mutabiq:\n\nLord Curzon ne 19 July 1905 ko Bengal partition order announce kiya tha, jo 16 October 1905 ko officially lagu hua. Iske virodh me Swadeshi and Boycott movement shuru hua tha.'
              : 'According to your notes (page 12), Lord Curzon announced the Partition of Bengal on 19 July 1905, which came into effect on 16 October 1905, sparking the Swadeshi Movement.',
          citations: [citation3],
          grounded: true,
          createdAt: new Date().toISOString(),
        };
      } else {
        // Generic notes grounding retrieval response
        const fallbackDoc = readyDocs[0];
        const citationGen: Citation = {
          chunkId: 'chunk-gen',
          documentId: fallbackDoc?.id || 'doc-1',
          documentName: fallbackDoc?.filename || 'Uploaded Notes',
          pageNumber: 1,
          snippet: fallbackDoc?.extractedSnippet || 'Retrieved verified passage from student notes.',
          score: 0.85,
        };

        botResponse = {
          id: `msg-${Date.now() + 1}`,
          conversationId: 'conv-1',
          role: 'assistant',
          content:
            language === 'hinglish'
              ? `Aapke notes (${fallbackDoc?.filename || 'selected library'}) ke mutabiq is vishay par relevant content mil gaya hai.\n\n${fallbackDoc?.extractedSnippet || 'Notes point to syllabus fundamentals.'}`
              : `Based on your uploaded material (${fallbackDoc?.filename || 'library'}):\n\n${fallbackDoc?.extractedSnippet || 'Relevant study notes verified.'}`,
          citations: [citationGen],
          grounded: true,
          createdAt: new Date().toISOString(),
        };
      }

      setMessages((prev) => [...prev, botResponse]);
      setIsStreaming(false);
      if (stopTrackingRef.current) stopTrackingRef.current();
    }, 700);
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

              {/* Message text with whitespace and formatting */}
              <div className="whitespace-pre-line font-sans">{msg.content}</div>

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
                      onClick={() => handleSendQuery(messages[messages.length - 2]?.content || '')}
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

        {isStreaming && (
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
            handleSendQuery();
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
              onClick={() => {
                setIsStreaming(false);
                if (stopTrackingRef.current) stopTrackingRef.current();
              }}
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

