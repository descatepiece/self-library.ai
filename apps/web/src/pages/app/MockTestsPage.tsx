import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation } from 'wouter';
import { useLibrary } from '../../context/LibraryContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { MockTest, TestAttempt, LanguageCode } from '../../types';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  FileCheck2,
  Plus,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  Award,
  Layers,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

export const MockTestsPage: React.FC = () => {
  const { libraries, activeLibrary } = useLibrary();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [, setLocation] = useLocation();

  const [tests, setTests] = useState<MockTest[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Configuration state
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [selectedLibId, setSelectedLibId] = useState<string>(activeLibrary?.id || (libraries[0]?.id || ''));
  const [title, setTitle] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(10);
  const [language, setLanguage] = useState<LanguageCode>(user?.preferredLanguage || 'hinglish');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const [testList, attemptList] = await Promise.all([
          api.getMockTests(selectedLibId || activeLibrary?.id),
          api.getAttempts(),
        ]);
        setTests(testList);
        setAttempts(attemptList);
      } catch (e) {
        console.error('Error loading tests', e);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [selectedLibId, activeLibrary?.id]);

  const handleGenerateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const lib = libraries.find((l) => l.id === selectedLibId) || libraries[0];
    if (!lib) {
      showToast('Please create or select a library first.', 'error');
      return;
    }

    try {
      setIsGenerating(true);
      const newTest = await api.createMockTest({
        libraryId: lib.id,
        libraryName: lib.name,
        title: title.trim() || `${lib.name} Diagnostic Mock Test`,
        questionCount,
        difficulty,
        timeLimitSeconds: timeLimitMinutes * 60,
        language,
      });

      setTests((prev) => [newTest, ...prev]);
      setIsConfigOpen(false);
      setTitle('');
      showToast('Mock test generated with verifier pass checked!', 'success');
      setLocation(`/app/tests/${newTest.id}/take`);
    } catch (e: any) {
      showToast(e?.message || 'Failed to generate mock test. Ensure your uploaded documents are processed.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-[var(--text)] tracking-tight font-serif">
              Mock Test Center
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]">
              <ShieldCheck className="w-3 h-3 text-[var(--primary)]" />
              Verifier Pass Active
            </span>
          </div>
          <p className="text-xs text-[var(--text-soft)] mt-0.5">
            Test yourself with multiple-choice questions generated solely from your uploaded material.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsConfigOpen(!isConfigOpen)}
        >
          {isConfigOpen ? 'Close Generator' : 'Generate New Test'}
        </Button>
      </div>

      {/* Generator Configuration Panel */}
      <AnimatePresence>
        {isConfigOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            onSubmit={handleGenerateTest}
            className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-card space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[var(--primary)]" />
                <h3 className="text-sm font-semibold text-[var(--text)] font-serif">
                  Configure Study Mock Test
                </h3>
              </div>
              <span className="text-xs font-mono text-[var(--text-soft)]">
                PRD F5 &bull; Strictly Grounded Questions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              {/* Library Target */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Target Library</label>
                <select
                  value={selectedLibId}
                  onChange={(e) => setSelectedLibId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                >
                  {libraries.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.documentCount} files)
                    </option>
                  ))}
                </select>
              </div>

              {/* Test Title */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Test Title (optional)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 1 Diagnostic Review"
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              {/* Language */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Test Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value="hinglish">Hinglish (Default)</option>
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="mr">मराठी (Marathi)</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>

              {/* Question Count */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Question Count</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value={5}>5 Questions (Quick Check)</option>
                  <option value={10}>10 Questions (Standard Test)</option>
                  <option value={15}>15 Questions (Full Exam Drill)</option>
                </select>
              </div>

              {/* Difficulty */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value="easy">Easy (Definitions &amp; Facts)</option>
                  <option value="medium">Medium (Standard Conceptual)</option>
                  <option value="hard">Hard (Multi-step Applications)</option>
                </select>
              </div>

              {/* Time Limit */}
              <div className="space-y-1.5">
                <label className="font-medium text-[var(--text)]">Time Limit</label>
                <select
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)]"
                >
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={20}>20 Minutes</option>
                  <option value={0}>No Time Limit</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsConfigOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isGenerating}
                icon={<Sparkles className="w-3.5 h-3.5" />}
              >
                {isGenerating ? 'AI Generating Test...' : 'Generate Verified Test'}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Available Tests List */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[var(--text)]">Available Tests</h3>

        {tests.length === 0 ? (
          <EmptyState
            icon={<FileCheck2 className="w-5 h-5 text-[var(--text-soft)]" />}
            title="No mock tests generated yet"
            description="Generate a practice test to measure your comprehension and identify weak topics before exam day."
            actionLabel="Generate Test"
            onAction={() => setIsConfigOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tests.map((test) => {
              const latestAttempt = attempts.find((a) => a.testId === test.id);

              return (
                <div
                  key={test.id}
                  className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] shadow-subtle flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="text-sm font-semibold text-[var(--text)] line-clamp-1">
                        {test.title}
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] capitalize">
                        {test.difficulty}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-soft)] mb-3">
                      <span className="font-medium text-[var(--text)]">{test.libraryName}</span>
                      <span>&bull;</span>
                      <span>{test.questions.length} Questions</span>
                      {test.timeLimitSeconds ? (
                        <>
                          <span>&bull;</span>
                          <span className="flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3" />
                            {Math.round(test.timeLimitSeconds / 60)}m
                          </span>
                        </>
                      ) : null}
                    </div>

                    {latestAttempt && (
                      <div className="p-2.5 rounded-lg bg-[var(--success-soft)] border border-[var(--success)]/20 text-xs text-[var(--success)] flex items-center justify-between font-mono mb-3">
                        <span>Previous Score:</span>
                        <span className="font-bold">
                          {latestAttempt.score} / {latestAttempt.maxScore} (
                          {Math.round((latestAttempt.score / latestAttempt.maxScore) * 100)}%)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                    <span className="text-[11px] font-mono text-[var(--text-soft)]">
                      Created {new Date(test.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      {latestAttempt && (
                        <Link href={`/app/tests/${test.id}/results`}>
                          <Button variant="secondary" size="sm">
                            Review Results
                          </Button>
                        </Link>
                      )}
                      <Link href={`/app/tests/${test.id}/take`}>
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<Play className="w-3.5 h-3.5" />}
                        >
                          {latestAttempt ? 'Retake' : 'Start Test'}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

