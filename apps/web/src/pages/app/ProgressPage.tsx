import React, { useState, useEffect } from 'react';
import { Link } from 'wouter';
import { api } from '../../lib/api';
import { TestAttempt, MockTest } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  TrendingUp,
  FileCheck2,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export const ProgressPage: React.FC = () => {
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [tests, setTests] = useState<MockTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const [a, t] = await Promise.all([api.getAttempts(), api.getMockTests()]);
        setAttempts(a);
        setTests(t);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  // Compute real data-driven metrics
  const totalAttempts = attempts.length;
  const averageScorePct =
    totalAttempts > 0
      ? Math.round(
          attempts.reduce((acc, curr) => acc + (curr.score / curr.maxScore) * 100, 0) /
            totalAttempts
        )
      : 0;

  // Aggregate missed topics across real test attempts
  const allWeakTopics = attempts.flatMap((a) => a.weakTopics || []);
  const topicCounts: Record<string, number> = {};
  allWeakTopics.forEach((t) => {
    topicCounts[t] = (topicCounts[t] || 0) + 1;
  });
  const frequentWeakTopics = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-app-ink tracking-tight">
          Study Progress &amp; Diagnostics
        </h1>
        <p className="text-xs text-app-ink-secondary mt-0.5">
          Real performance data gathered exclusively from your completed practice tests.
        </p>
      </div>

      {totalAttempts === 0 ? (
        <EmptyState
          icon={<TrendingUp className="w-5 h-5" />}
          title="No test data available yet"
          description="Complete your first mock test in the Test Center to unlock genuine weak-topic diagnostics and performance analytics."
          actionLabel="Take a Mock Test"
          onAction={() => window.location.assign('/app/tests')}
        />
      ) : (
        <>
          {/* Key Metric Gauges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1">
              <span className="text-xs font-mono text-[var(--text-soft)]">Completed Tests</span>
              <div className="text-2xl font-bold font-mono text-[var(--text)]">
                {totalAttempts}
              </div>
              <p className="text-[11px] text-[var(--text-soft)]">
                Practice exams evaluated strictly against your notes
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1">
              <span className="text-xs font-mono text-[var(--text-soft)]">Average Accuracy</span>
              <div className="text-2xl font-bold font-mono text-[var(--text)]">
                {averageScorePct}%
              </div>
              <p className="text-[11px] text-[var(--text-soft)]">
                Mean score across all diagnostic attempts
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1">
              <span className="text-xs font-mono text-[var(--text-soft)]">Topics Requiring Revision</span>
              <div className="text-2xl font-bold font-mono text-[var(--warning)]">
                {frequentWeakTopics.length}
              </div>
              <p className="text-[11px] text-[var(--text-soft)]">
                Specific areas where questions were answered incorrectly
              </p>
            </div>
          </div>

          {/* Weak Topics Section */}
          <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                <h3 className="text-sm font-semibold text-[var(--text)] font-serif">
                  Diagnosed Weak Topics
                </h3>
              </div>
              <span className="text-xs font-mono text-[var(--text-soft)]">
                {frequentWeakTopics.length} Identified
              </span>
            </div>

            {frequentWeakTopics.length === 0 ? (
              <div className="p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                <span>Great job! No recurring weak topics detected in your recent test submissions.</span>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-soft)] leading-relaxed">
                  The system noticed incorrect answers in these specific syllabus sections. We suggest asking your notes for a detailed explanation of these concepts:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {frequentWeakTopics.map(([topic, count], idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="font-semibold text-[var(--text)]">{topic}</span>
                        <span className="text-[11px] text-[var(--text-soft)] block font-mono">
                          Missed in {count} {count === 1 ? 'attempt' : 'attempts'}
                        </span>
                      </div>
                      <Link href="/app/ask">
                        <Button variant="outline" size="sm">
                          Revise Concept
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recent Test Attempts History */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-app-ink">
              Recent Attempt History
            </h3>

            <div className="bg-app-surface border border-app-border rounded-xl shadow-subtle overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-app-border text-[11px] font-mono text-app-ink-tertiary bg-app-surface-subtle">
                    <th className="py-2.5 px-4 font-medium">Test Name</th>
                    <th className="py-2.5 px-4 font-medium">Score</th>
                    <th className="py-2.5 px-4 font-medium">Accuracy</th>
                    <th className="py-2.5 px-4 font-medium">Submitted</th>
                    <th className="py-2.5 px-4 font-medium text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border">
                  {attempts.map((att) => {
                    const pct = Math.round((att.score / att.maxScore) * 100);
                    return (
                      <tr key={att.id} className="hover:bg-app-surface-subtle transition-colors">
                        <td className="py-3 px-4 font-medium text-app-ink">
                          {att.testTitle}
                        </td>
                        <td className="py-3 px-4 font-mono font-medium text-app-ink">
                          {att.score} / {att.maxScore}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <span
                            className={
                              pct >= 60 ? 'text-study-success font-semibold' : 'text-study-warning'
                            }
                          >
                            {pct}%
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-app-ink-tertiary">
                          {new Date(att.submittedAt || att.startedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/app/tests/${att.testId}/results`}>
                            <Button variant="ghost" size="sm">
                              View Results
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

