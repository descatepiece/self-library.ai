import React from 'react';
import { Link } from 'wouter';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Hero3DStage } from '../../components/3d/Hero3DStage';
import {
  ShieldCheck,
  Languages,
  FileCheck2,
  BookOpen,
  ArrowRight,
  FileText,
  CheckCircle2,
  Lock,
  Sparkles,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Editorial Hero */}
      <section className="text-center space-y-6 pt-4 sm:pt-6 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-public-crimson-light text-rose-300 text-xs font-medium border border-public-crimson-border shadow-[0_0_15px_rgba(163,28,27,0.2)]">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Strict Grounding &bull; Zero Hallucination Guarantee</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-app-ink leading-[1.15]">
          Your notes. Your language.{' '}
          <span className="text-rose-400 underline decoration-public-crimson/50 decoration-2 underline-offset-4">
            Answers only from your material.
          </span>
        </h1>

        <p className="text-sm sm:text-base text-app-ink-secondary leading-relaxed max-w-2xl mx-auto font-sans">
          Upload your semester PDFs, professor slides, and handwritten notes once. Ask questions in Hinglish, Marathi, Kannada, Hindi, or English.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link href="/signup">
            <Button variant="primary" size="lg" icon={<ArrowRight className="w-4 h-4" />}>
              Get Started Free
            </Button>
          </Link>
          <Link href="/features">
            <Button variant="secondary" size="lg">
              Explore Grounded RAG
            </Button>
          </Link>
        </div>

        <div className="text-xs text-app-ink-tertiary pt-1 flex items-center justify-center gap-4">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Free 100 MB study cloud
          </span>
          <span>&bull;</span>
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-rose-400" /> Notes stay 100% private
          </span>
        </div>
      </section>

      {/* 3D Knowledge Core Interactive Stage */}
      <section className="relative w-full max-w-5xl mx-auto -my-4">
        <Hero3DStage />
      </section>

      {/* Interactive Product Preview Card */}
      <section className="max-w-4xl mx-auto">
        <div className="rounded-2xl bg-public-surface border border-white/10 hover:border-public-crimson/40 shadow-card hover:shadow-crimson-glow transition-all duration-300 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-app-ink">
                Live Study Question Simulation
              </span>
              <span className="text-xs text-app-ink-tertiary font-mono">
                Physics Semester 3 &bull; Hinglish
              </span>
            </div>
            <Badge variant="success">Strict Mode Active</Badge>
          </div>

          {/* Simulated Dialogue */}
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="flex flex-col items-end">
              <div className="bg-public-crimson text-white p-3.5 rounded-xl rounded-tr-xs max-w-md shadow-subtle">
                Hooke’s Law kya hai aur Young’s Modulus ka formula batao?
              </div>
            </div>

            <div className="flex flex-col items-start">
              <div className="bg-[#171717] border border-white/10 text-app-ink p-4 rounded-xl rounded-tl-xs max-w-xl leading-relaxed space-y-3">
                <p>
                  Aapke uploaded notes ke page 14 ke mutabiq, Hooke’s Law state karta hai ki elastic limits ke andar stress is directly proportional to strain:
                </p>
                <div className="p-2.5 rounded bg-public-surface border border-white/10 font-mono text-xs text-rose-300">
                  &sigma; = E &bull; &epsilon; (Stress = Young’s Modulus &times; Strain)
                </div>
                <p>
                  Yahan E Young’s Modulus of Elasticity hai jo material ki stiffness measure karta hai.
                </p>

                <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-xs">
                  <span className="text-[10px] font-mono text-app-ink-tertiary">Verified Citation:</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono text-[11px]">
                    <FileText className="w-3 h-3 text-emerald-400" /> [S1] Physics_Sem3.pdf &bull; p.14
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars of Product Design */}
      <section className="space-y-6">
        <div className="text-center space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-semibold text-app-ink tracking-tight">
            Designed for genuine exam preparation
          </h2>
          <p className="text-xs text-app-ink-secondary">
            Built to eliminate pre-exam panic, hallucinated chatbot answers, and language barriers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-public-surface border border-white/10 hover:border-emerald-500/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-all duration-300 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-app-ink">Strict Grounding</h3>
            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Answers come solely from your notes. If something isn't in your files, the assistant refuses to guess.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-public-surface border border-white/10 hover:border-public-crimson/40 hover:shadow-crimson-glow transition-all duration-300 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-public-crimson/15 text-rose-400 flex items-center justify-center">
              <Languages className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-app-ink">Indic Multilingual</h3>
            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Ask in Hinglish, Marathi, Kannada, Hindi or English. Cross-language retrieval understands any question.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-public-surface border border-white/10 hover:border-emerald-500/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] transition-all duration-300 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-study-warning-bg text-amber-400 flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-app-ink">Auto-Scored Mock Tests</h3>
            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Generate diagnostic MCQ tests with answer keys, citations, and weak-topic analysis.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-public-surface border border-white/10 hover:border-public-crimson/40 hover:shadow-crimson-glow transition-all duration-300 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/5 text-rose-300 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-app-ink">Notes Studio</h3>
            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Produce one-page summaries, flashcards, formula cheat sheets, and export cleanly as PDF/DOCX.
            </p>
          </div>
        </div>
      </section>

      {/* Target Personas Section */}
      <section className="p-8 rounded-2xl bg-app-surface border border-app-border shadow-card space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-semibold text-app-ink">Who studies with Self Library?</h2>
          <p className="text-xs text-app-ink-secondary">Real students solving real revision challenges.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-app-bg border border-app-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-app-ink">College Students (Hinglish)</span>
              <span className="text-[10px] font-mono text-app-ink-tertiary">Semester Revision</span>
            </div>
            <p className="text-app-ink-secondary italic font-serif">
              &ldquo;Bhai kal exam hai, bas professor ke slide 12 se formula samjha de!&rdquo;
            </p>
          </div>

          <div className="p-4 rounded-xl bg-app-bg border border-app-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-app-ink">Regional-Medium Students</span>
              <span className="text-[10px] font-mono text-app-ink-tertiary">Mother Tongue Clarification</span>
            </div>
            <p className="text-app-ink-secondary italic font-serif">
              &ldquo;इंग्रजी नोट्स आहेत पण समजायला मराठीत स्पष्टीकरण हवे आहे.&rdquo;
            </p>
          </div>

          <div className="p-4 rounded-xl bg-app-bg border border-app-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-app-ink">Competitive Exam Aspirants</span>
              <span className="text-[10px] font-mono text-app-ink-tertiary">UPSC / GATE Drills</span>
            </div>
            <p className="text-app-ink-secondary italic font-serif">
              &ldquo;Turn 100+ pages of handwritten notes into practice tests with weak-topic tracking.&rdquo;
            </p>
          </div>

          <div className="p-4 rounded-xl bg-app-bg border border-app-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-app-ink">Private Tutors &amp; Teachers</span>
              <span className="text-[10px] font-mono text-app-ink-tertiary">Class Handouts</span>
            </div>
            <p className="text-app-ink-secondary italic font-serif">
              &ldquo;Generate verified 10-question MCQ papers and formula sheets in 30 seconds.&rdquo;
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

