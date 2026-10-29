import React, { useState, useEffect } from 'react';
import { useRoute, useLocation, Link } from 'wouter';
import { MockTest, TestQuestion } from '../../types';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../context/ToastContext';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const ActiveTestPage: React.FC = () => {
  const [, params] = useRoute('/app/tests/:id/take');
  const [, setLocation] = useLocation();
  const testId = params?.id;

  const { showToast } = useToast();

  const [test, setTest] = useState<MockTest | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!testId) return;
      const tests = await api.getMockTests();
      const target = tests.find((t) => t.id === testId);
      if (target) {
        setTest(target);
        if (target.timeLimitSeconds && target.timeLimitSeconds > 0) {
          setSecondsRemaining(target.timeLimitSeconds);
        }
      }
    };
    load();
  }, [testId]);

  // Countdown timer
  useEffect(() => {
    if (secondsRemaining === null || secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          handleSubmitTest(); // Auto-submit when time expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsRemaining]);

  if (!test) {
    return (
      <div className="p-8 text-center text-xs text-app-ink-secondary">
        Loading test questions...
      </div>
    );
  }

  const currentQ: TestQuestion = test.questions[currentIdx];
  const totalQuestions = test.questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;

  const handleSelectOption = (optionIndex: number) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQ.id]: optionIndex,
    }));
  };

  const toggleReview = () => {
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQ.id]: !prev[currentQ.id],
    }));
  };

  const handleSubmitTest = async () => {
    try {
      setIsSubmitting(true);
      // Calculate real score based on correctIndex in verified questions
      let score = 0;
      const weakTopicsSet = new Set<string>();

      test.questions.forEach((q) => {
        const chosen = selectedAnswers[q.id];
        if (chosen === q.correctIndex) {
          score += 1;
        } else {
          weakTopicsSet.add(q.topic);
        }
      });

      const attempt = await api.submitAttempt({
        testId: test.id,
        testTitle: test.title,
        libraryId: test.libraryId,
        ownerId: 'user-default',
        startedAt: new Date(Date.now() - 300000).toISOString(),
        submittedAt: new Date().toISOString(),
        score,
        maxScore: totalQuestions,
        selectedAnswers,
        weakTopics: Array.from(weakTopicsSet),
      });

      showToast(`Test completed! Your score: ${score} / ${totalQuestions}`, 'success');
      setLocation(`/app/tests/${test.id}/results`);
    } catch (e) {
      showToast('Error submitting test attempt', 'error');
    } finally {
      setIsSubmitting(false);
      setIsSubmitModalOpen(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Test Control Bar */}
      <div className="p-4 rounded-xl bg-app-surface border border-app-border flex items-center justify-between gap-4 shadow-subtle">
        <div>
          <h2 className="text-sm font-semibold text-app-ink line-clamp-1">{test.title}</h2>
          <span className="text-xs text-app-ink-secondary font-mono">
            {test.libraryName} &bull; {answeredCount} of {totalQuestions} answered
          </span>
        </div>

        <div className="flex items-center gap-4">
          {secondsRemaining !== null && (
            <div
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-semibold',
                secondsRemaining < 60
                  ? 'bg-study-error-bg text-study-error border-study-error-border animate-pulse'
                  : 'bg-app-surface-muted text-app-ink border-app-border'
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTimer(secondsRemaining)}</span>
            </div>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsSubmitModalOpen(true)}
          >
            Submit Test
          </Button>
        </div>
      </div>

      {/* Question Navigation Matrix */}
      <div className="p-3 rounded-lg bg-app-surface border border-app-border flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[11px] font-mono text-app-ink-tertiary mr-2 shrink-0">
          Jump to:
        </span>
        {test.questions.map((q, idx) => {
          const isAnswered = selectedAnswers[q.id] !== undefined;
          const isMarked = markedForReview[q.id];
          const isCurrent = idx === currentIdx;

          return (
            <button
              key={q.id}
              onClick={() => setCurrentIdx(idx)}
              className={cn(
                'w-8 h-8 rounded text-xs font-mono font-medium transition-colors shrink-0 flex items-center justify-center relative cursor-pointer',
                isCurrent
                  ? 'ring-2 ring-accent bg-accent text-white font-bold'
                  : isMarked
                  ? 'bg-study-warning-bg text-study-warning border border-study-warning-border'
                  : isAnswered
                  ? 'bg-accent-light text-accent border border-accent-border'
                  : 'bg-app-surface-muted text-app-ink-secondary border border-app-border hover:bg-app-border'
              )}
            >
              {idx + 1}
              {isMarked && (
                <span className="w-1.5 h-1.5 rounded-full bg-study-warning absolute top-0.5 right-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Question Card */}
      <div className="p-6 sm:p-8 rounded-xl bg-app-surface border border-app-border shadow-card space-y-6">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-accent bg-accent-light px-2.5 py-0.5 rounded">
              Question {currentIdx + 1} of {totalQuestions}
            </span>
            <span className="text-xs text-app-ink-secondary font-mono">&bull; {currentQ.topic}</span>
          </div>

          <button
            onClick={toggleReview}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer',
              markedForReview[currentQ.id]
                ? 'bg-study-warning-bg text-study-warning border-study-warning-border'
                : 'bg-app-surface-muted text-app-ink-secondary border-app-border hover:text-app-ink'
            )}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{markedForReview[currentQ.id] ? 'Marked for Review' : 'Mark for Review'}</span>
          </button>
        </div>

        {/* Question Text */}
        <h3 className="text-base sm:text-lg font-medium text-app-ink leading-relaxed">
          {currentQ.question}
        </h3>

        {/* Options List */}
        <div className="space-y-3">
          {currentQ.options.map((option, optIdx) => {
            const isSelected = selectedAnswers[currentQ.id] === optIdx;

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectOption(optIdx)}
                className={cn(
                  'w-full p-4 rounded-xl border text-left text-xs sm:text-sm transition-all flex items-center justify-between cursor-pointer',
                  isSelected
                    ? 'bg-accent-light text-app-ink border-accent font-medium shadow-subtle ring-1 ring-accent'
                    : 'bg-app-bg text-app-ink border-app-border hover:bg-app-surface-subtle hover:border-app-border-strong'
                )}
              >
                <span>{option}</span>
                <span
                  className={cn(
                    'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ml-3',
                    isSelected
                      ? 'border-accent bg-accent text-white'
                      : 'border-app-ink-muted bg-app-surface'
                  )}
                >
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Navigation Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-app-border">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Previous
          </Button>

          {currentIdx < totalQuestions - 1 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))}
            >
              Next Question &rarr;
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsSubmitModalOpen(true)}
            >
              Finish &amp; Review Score
            </Button>
          )}
        </div>
      </div>

      {/* Submit Confirmation Dialog */}
      <Dialog
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Submit test for scoring?"
        description={`You have answered ${answeredCount} of ${totalQuestions} questions. Unanswered questions will be scored as 0.`}
      >
        <div className="flex items-center justify-end gap-2 pt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsSubmitModalOpen(false)}
            disabled={isSubmitting}
          >
            Continue Test
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            onClick={handleSubmitTest}
          >
            Confirm &amp; Grade Test
          </Button>
        </div>
      </Dialog>
    </div>
  );
};

