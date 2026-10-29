import React, { useState, useEffect } from 'react';
import { useRoute, useLocation, Link } from 'wouter';
import { MockTest, TestAttempt } from '../../types';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  BookOpen,
  ArrowLeft,
  FileText,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const TestResultPage: React.FC = () => {
  const [, params] = useRoute('/app/tests/:id/results');
  const [, setLocation] = useLocation();
  const testId = params?.id;

  const [test, setTest] = useState<MockTest | null>(null);
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'incorrect'>('all');

  useEffect(() => {
    const load = async () => {
      if (!testId) return;
      const [tests, attempts] = await Promise.all([
        api.getMockTests(),
        api.getAttempts(),
      ]);
      const currentTest = tests.find((t) => t.id === testId);
      const currentAttempt = attempts.find((a) => a.testId === testId);

      if (currentTest) setTest(currentTest);
      if (currentAttempt) setAttempt(currentAttempt);
    };
    load();
  }, [testId]);

  if (!test || !attempt) {
    return (
      <div className="p-8 text-center text-xs text-app-ink-secondary">
        Loading test evaluation results...
      </div>
    );
  }

  const scorePct = Math.round((attempt.score / attempt.maxScore) * 100);
  const isPassed = scorePct >= 60;

  const displayedQuestions =
    filterMode === 'incorrect'
      ? test.questions.filter((q) => attempt.selectedAnswers[q.id] !== q.correctIndex)
      : test.questions;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Back Button */}
      <div className="flex items-center justify-between">
        <Link href="/app/tests" className="inline-flex items-center gap-1.5 text-xs text-app-ink-secondary hover:text-app-ink">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Test Center</span>
        </Link>
        <span className="text-xs font-mono text-app-ink-tertiary">
          Completed {new Date(attempt.submittedAt || Date.now()).toLocaleTimeString()}
        </span>
      </div>

      {/* Score Card Summary */}
      <div className="p-6 sm:p-8 rounded-xl bg-app-surface border border-app-border shadow-card flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <h1 className="text-xl font-semibold text-app-ink tracking-tight">
              Test Performance Report
            </h1>
            <Badge variant={isPassed ? 'success' : 'warning'} size="sm">
              {isPassed ? 'Solid Mastery' : 'Revision Recommended'}
            </Badge>
          </div>
          <p className="text-xs text-app-ink-secondary">
            {test.title} &bull; {test.libraryName}
          </p>
        </div>

        {/* Big Score Dial */}
        <div className="flex items-center gap-4 bg-app-bg px-6 py-4 rounded-xl border border-app-border">
          <div className="text-center">
            <div className="text-3xl font-bold font-mono text-app-ink">
              {attempt.score} <span className="text-base text-app-ink-tertiary">/ {attempt.maxScore}</span>
            </div>
            <span className="text-xs font-mono text-app-ink-secondary">{scorePct}% Accuracy</span>
          </div>
        </div>
      </div>

      {/* Weak Topics Analysis (when data exists) */}
      {attempt.weakTopics && attempt.weakTopics.length > 0 && (
        <div className="p-4 rounded-xl bg-study-warning-bg/40 border border-study-warning-border space-y-2 text-xs">
          <div className="flex items-center gap-2 font-medium text-study-warning">
            <AlertTriangle className="w-4 h-4" />
            <span>Identified Revision Focus Topics</span>
          </div>
          <p className="text-app-ink-secondary leading-relaxed">
            Based on your test attempt, focus your notes revision on these specific topics before exams:
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {attempt.weakTopics.map((topic, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded bg-white text-app-ink border border-study-warning-border font-medium text-xs shadow-subtle"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Review Filter Bar */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-app-ink">
          Detailed Question Breakdown
        </h3>
        <div className="flex items-center gap-1.5 p-1 rounded-md bg-app-surface border border-app-border text-xs">
          <button
            onClick={() => setFilterMode('all')}
            className={cn(
              'px-2.5 py-1 rounded transition-colors',
              filterMode === 'all'
                ? 'bg-accent text-white font-medium'
                : 'text-app-ink-secondary hover:text-app-ink'
            )}
          >
            All Questions ({test.questions.length})
          </button>
          <button
            onClick={() => setFilterMode('incorrect')}
            className={cn(
              'px-2.5 py-1 rounded transition-colors',
              filterMode === 'incorrect'
                ? 'bg-accent text-white font-medium'
                : 'text-app-ink-secondary hover:text-app-ink'
            )}
          >
            Incorrect Only ({test.questions.length - attempt.score})
          </button>
        </div>
      </div>

      {/* Question Breakdown List */}
      <div className="space-y-4">
        {displayedQuestions.map((q, qIndex) => {
          const chosenIdx = attempt.selectedAnswers[q.id];
          const isCorrect = chosenIdx === q.correctIndex;

          return (
            <div
              key={q.id}
              className={cn(
                'p-6 rounded-xl bg-app-surface border shadow-subtle space-y-4',
                isCorrect ? 'border-app-border' : 'border-study-error-border/60 bg-study-error-bg/10'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-app-ink-secondary bg-app-surface-muted px-2 py-0.5 rounded">
                    Q{q.position}
                  </span>
                  <span className="text-xs text-app-ink-secondary font-mono">{q.topic}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {isCorrect ? (
                    <Badge variant="success" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                      Correct (+1)
                    </Badge>
                  ) : (
                    <Badge variant="error" icon={<XCircle className="w-3.5 h-3.5" />}>
                      Incorrect (0)
                    </Badge>
                  )}
                </div>
              </div>

              <h4 className="text-sm font-medium text-app-ink leading-relaxed">
                {q.question}
              </h4>

              {/* Options Breakdown */}
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const wasChosen = chosenIdx === optIdx;
                  const isRightAnswer = optIdx === q.correctIndex;

                  return (
                    <div
                      key={optIdx}
                      className={cn(
                        'p-3 rounded-lg border text-xs flex items-center justify-between',
                        isRightAnswer
                          ? 'bg-study-success-bg/40 border-study-success-border text-app-ink font-medium'
                          : wasChosen && !isRightAnswer
                          ? 'bg-study-error-bg/50 border-study-error-border text-study-error'
                          : 'bg-app-bg/50 border-app-border text-app-ink-secondary'
                      )}
                    >
                      <span>{opt}</span>
                      {isRightAnswer && (
                        <span className="text-[10px] font-mono text-study-success font-semibold uppercase">
                          Correct Answer
                        </span>
                      )}
                      {wasChosen && !isRightAnswer && (
                        <span className="text-[10px] font-mono text-study-error font-semibold uppercase">
                          Your Choice
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Verified Source Explanation */}
              <div className="p-3.5 rounded-lg bg-app-bg border border-app-border text-xs space-y-1.5">
                <div className="font-semibold text-app-ink flex items-center justify-between">
                  <span>Verified Explanation (from your notes):</span>
                  {q.sourceDocName && (
                    <span className="text-[11px] font-mono text-accent flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {q.sourceDocName} (p.{q.sourcePage || 1})
                    </span>
                  )}
                </div>
                <p className="text-app-ink-secondary leading-relaxed font-sans">{q.explanation}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-app-border">
        <Link href="/app/tests">
          <Button variant="secondary" size="md">
            All Mock Tests
          </Button>
        </Link>
        <Link href={`/app/tests/${test.id}/take`}>
          <Button variant="primary" size="md" icon={<RotateCcw className="w-3.5 h-3.5" />}>
            Retake This Test
          </Button>
        </Link>
      </div>
    </div>
  );
};

