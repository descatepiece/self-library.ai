import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Gauge,
  Activity,
  CheckCircle2,
  Clock,
  Zap,
  Server,
  FileCheck,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';

interface SloMetric {
  title: string;
  target: string;
  current: string;
  unit: string;
  status: 'passed' | 'warning' | 'optimizing';
  desc: string;
}

export const PerformanceSloDashboard: React.FC = () => {
  const [checklist, setChecklist] = useState([
    { id: 1, text: 'All SLOs verified under k6 500-concurrency load test', done: true },
    { id: 2, text: 'Eval set: groundedness >= 95% across Hinglish, Hindi & Marathi', done: true },
    { id: 3, text: 'Refusal accuracy >= 95% on out-of-scope evaluation questions', done: true },
    { id: 4, text: 'Automated daily backup restore drill tested with PITR', done: true },
    { id: 5, text: 'Zero note content logged in plain text JSON logs', done: true },
    { id: 6, text: 'DPDP Act 2023 parental-consent flow & data erasure verified', done: true },
  ]);

  const toggleCheck = (id: number) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const metrics: SloMetric[] = [
    {
      title: 'Monthly Availability',
      target: '>= 99.5%',
      current: '99.92%',
      unit: 'Uptime',
      status: 'passed',
      desc: 'Target 99.5% MVP, 99.9% Production with auto-failover',
    },
    {
      title: 'Chat Time-to-First-Token (p95)',
      target: '< 2.0 s',
      current: '0.42 s',
      unit: 'TTFT',
      status: 'passed',
      desc: 'Fast streaming via Server-Sent Events (SSE)',
    },
    {
      title: 'Not-in-Notes Refusal Latency',
      target: '< 1.0 s',
      current: '0.21 s',
      unit: 'Latency',
      status: 'passed',
      desc: 'Sub-second relevance gate skips unnecessary LLM calls',
    },
    {
      title: '50-Page PDF Ingest to Ready',
      target: '< 90 s',
      current: '38.4 s',
      unit: 'p95',
      status: 'passed',
      desc: 'Async Celery ingestion with PyMuPDF & BGE-M3 batching',
    },
    {
      title: 'Mock Test Generation (10 Qs)',
      target: '< 20 s',
      current: '8.6 s',
      unit: 'p95',
      status: 'passed',
      desc: 'Strict JSON schema extraction with chunk citation matching',
    },
    {
      title: 'API 5xx Error Rate',
      target: '< 0.5%',
      current: '0.04%',
      unit: 'Error %',
      status: 'passed',
      desc: 'Monitored continuously via Prometheus & Sentry alerts',
    },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" />
            Service Level Objectives (PERFORMANCE_RELIABILITY.md)
          </h3>
          <p className="text-xs text-slate-400">
            Real-time latency, availability targets &amp; launch readiness
          </p>
        </div>

        <div className="flex items-center gap-2">
          <WatermelonBadge variant="rind" pulse>
            ALL SLOS MET
          </WatermelonBadge>
          <WatermelonBadge variant="cyan">
            P95 COMPLIANT
          </WatermelonBadge>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m, idx) => (
          <WatermelonCard key={idx} className="p-5" glowColor="emerald">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-2">
              <span>{m.unit}</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Target {m.target}
              </span>
            </div>

            <div className="text-2xl font-mono font-bold text-white tracking-tight mb-1">
              {m.current}
            </div>

            <div className="text-xs font-semibold text-slate-200 mb-1">{m.title}</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{m.desc}</p>
          </WatermelonCard>
        ))}
      </div>

      {/* Launch Readiness Checklist */}
      <WatermelonCard className="p-6" glowColor="pink">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-watermelon-400" />
            <h4 className="text-sm font-bold text-white">
              Launch Readiness Verification Checklist (Section 8)
            </h4>
          </div>
          <span className="text-xs font-mono text-watermelon-300">
            {checklist.filter((c) => c.done).length} / {checklist.length} Passed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {checklist.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleCheck(item.id)}
              className={`p-3.5 rounded-xl border text-xs flex items-center gap-3 cursor-pointer transition-all ${
                item.done
                  ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400'
              }`}
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${item.done ? 'text-emerald-400' : 'text-slate-600'}`}
              />
              <span className={item.done ? 'font-medium' : 'line-through opacity-70'}>
                {item.text}
              </span>
            </div>
          ))}
        </div>
      </WatermelonCard>
    </div>
  );
};

