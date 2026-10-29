import React from 'react';
import { Link } from 'wouter';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { IngestionPipeline3D } from '../../components/3d/IngestionPipeline3D';
import {
  ShieldCheck,
  Languages,
  FileCheck2,
  BookOpen,
  ArrowRight,
  Database,
  Cpu,
  Scissors,
  CheckCircle2,
} from 'lucide-react';

export const FeaturesPage: React.FC = () => {
  return (
    <div className="space-y-16 max-w-5xl mx-auto">
      <div className="text-center space-y-3">
        <Badge variant="accent">Technical Architecture &amp; Capabilities</Badge>
        <h1 className="text-2xl sm:text-4xl font-semibold text-app-ink tracking-tight">
          How Self Library Works
        </h1>
        <p className="text-xs sm:text-sm text-app-ink-secondary max-w-xl mx-auto leading-relaxed">
          A deep dive into our strict grounding pipeline, multilingual vector retrieval, and verification engine.
        </p>
      </div>

      {/* Feature 1: Strict Grounding */}
      <section className="p-6 sm:p-8 rounded-2xl bg-public-surface border border-white/10 hover:border-emerald-500/30 hover:shadow-[0_0_20px_rgba(16,185,129,0.15)] transition-all duration-300 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-app-ink">
              1. Strict Grounded RAG (Zero Hallucination)
            </h2>
            <span className="text-xs text-app-ink-tertiary font-mono">PROMPTS.md &bull; Temperature 0.1</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-app-ink-secondary leading-relaxed">
          General chatbots answer from the open internet, frequently guessing formulas or inventing explanations that conflict with your professor&apos;s syllabus. Self Library operates strictly in <strong>Strict Mode</strong>:
        </p>

        <ul className="space-y-2 text-xs text-app-ink-secondary">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>Answers use <strong>only</strong> retrieved chunks from your selected study files.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>If an answer is missing or partially covered, the assistant immediately refuses: <em>&ldquo;Ye tumhare notes me nahi mila.&rdquo;</em></span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>Every single statement is backed by verifiable citations [S1], [S2] pointing to the exact document and page.</span>
          </li>
        </ul>
      </section>

      {/* Feature 2: 3D Ingestion & Embedding Pipeline Simulator */}
      <section className="space-y-4">
        <IngestionPipeline3D />
      </section>

      {/* Feature 3: Mock Test Generation with Verifier Pass */}
      <section className="p-6 sm:p-8 rounded-2xl bg-public-surface border border-white/10 hover:border-public-crimson/40 hover:shadow-crimson-glow transition-all duration-300 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-public-crimson/15 text-rose-400 flex items-center justify-center">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-app-ink">
              3. Automated Mock Tests with Dual-Pass Verifier
            </h2>
            <span className="text-xs text-app-ink-tertiary font-mono">TRD Section 5 &bull; Auto-Graded</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-app-ink-secondary leading-relaxed">
          Generating trustworthy mock tests requires more than a single LLM prompt. Each question passes through a strict verification step:
        </p>

        <div className="p-4 rounded-xl bg-[#171717] border border-white/10 font-mono text-xs text-app-ink space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold">Step 1:</span> Primary model generates 4 options with exact 1 correct answer based on chunk.
          </div>
          <div className="flex items-center gap-2 text-rose-300">
            <span className="text-rose-400 font-bold">Step 2:</span> Second fast verifier model confirms: <code className="bg-rose-950/40 px-1.5 py-0.5 rounded border border-rose-500/20">{`{"supported": true, "single_correct": true}`}</code>.
          </div>
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold">Step 3:</span> Stored in schema.sql with source_chunk_ids for student review.
          </div>
        </div>
      </section>

      <div className="text-center pt-4">
        <Link href="/signup">
          <Button variant="primary" size="lg" icon={<ArrowRight className="w-4 h-4" />}>
            Try Self Library Now
          </Button>
        </Link>
      </div>
    </div>
  );
};

