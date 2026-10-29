import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  UploadCloud,
  ShieldCheck,
  FileSearch,
  Scissors,
  Cpu,
  Database,
  ArrowRight,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';
import { WatermelonButton } from '../ui/WatermelonButton';

interface StepInfo {
  id: number;
  name: string;
  subtext: string;
  duration: string;
  icon: React.ReactNode;
  color: 'watermelon' | 'rind' | 'cyan' | 'amber' | 'purple';
  details: string[];
}

export const IngestionPipeline3D: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number>(3);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const steps: StepInfo[] = [
    {
      id: 1,
      name: 'Direct S3 Upload',
      subtext: 'Presigned S3/R2 URL',
      duration: '~ 1.2s',
      icon: <UploadCloud className="w-5 h-5" />,
      color: 'cyan',
      details: [
        'Browser uploads direct to S3 bucket (API never proxies large files)',
        'Content-length and MIME type validation in signed conditions',
        'Random storage key assigned (never user original filename)',
      ],
    },
    {
      id: 2,
      name: 'ClamAV Malware Scan',
      subtext: 'MIME & Quarantine Check',
      duration: '~ 0.8s',
      icon: <ShieldCheck className="w-5 h-5" />,
      color: 'rind',
      details: [
        'ClamAV container scans for malicious payload & polyglot PDF bugs',
        'Decompression ratio checked to prevent zip-bomb attacks',
        'Status updated: scanned or rejected (quarantined)',
      ],
    },
    {
      id: 3,
      name: 'PyMuPDF & Indic OCR',
      subtext: 'Tesseract / Indic Vision',
      duration: '~ 4.5s',
      icon: <FileSearch className="w-5 h-5" />,
      color: 'watermelon',
      details: [
        'PyMuPDF extracts native digital text layers with slide/page tags',
        'Fallback to OCR engine for handwritten or scanned diagrams',
        'Supports Noto Sans scripts: Devanagari (Hindi, Marathi), Kannada, Latin',
      ],
    },
    {
      id: 4,
      name: 'Clean & NFC Chunker',
      subtext: '400-700 tokens + overlap',
      duration: '~ 1.1s',
      icon: <Scissors className="w-5 h-5" />,
      color: 'amber',
      details: [
        'Unicode NFC normalization (critical for Devanagari conjuncts)',
        'Header, footer and slide repeat noise stripped',
        'Structure-aware chunking preserving tables and section headings',
      ],
    },
    {
      id: 5,
      name: 'BGE-M3 Multilingual Vector',
      subtext: '1024-dim Vectorization',
      duration: '~ 2.8s',
      icon: <Cpu className="w-5 h-5" />,
      color: 'purple',
      details: [
        'Multilingual embedding: Cross-lingual retrieval (Marathi Q -> Hindi doc)',
        'Exact 1024-dimension float output matching pgvector schema',
        'tsvector keyword tokens generated simultaneously for BM25 hybrid search',
      ],
    },
    {
      id: 6,
      name: 'pgvector HNSW Store',
      subtext: 'RLS Isolated Table',
      duration: '~ 0.5s',
      icon: <Database className="w-5 h-5" />,
      color: 'rind',
      details: [
        'HNSW index with cosine distance operators for fast sub-50ms search',
        'Row-Level Security enforces owner_id match at database engine level',
        'Status marked "ready", SSE event pushed to student UI',
      ],
    },
  ];

  const runSimulation = () => {
    setIsSimulating(true);
    setActiveStep(1);

    let current = 1;
    const interval = setInterval(() => {
      current++;
      if (current > steps.length) {
        clearInterval(interval);
        setIsSimulating(false);
      } else {
        setActiveStep(current);
      }
    }, 1400);
  };

  const currentStepData = steps.find((s) => s.id === activeStep) || steps[0];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#1E1E1E]/80 border border-white/10 backdrop-blur-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            3D Ingestion Architecture Pipeline (TRD Section 3)
          </h3>
          <p className="text-xs text-slate-400">
            50-page PDF ready in &lt; 90s p95 target (PERFORMANCE_RELIABILITY.md)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <WatermelonButton
            onClick={runSimulation}
            disabled={isSimulating}
            variant="watermelon"
            size="sm"
            className="bg-gradient-to-r from-[#A31C1B] to-[#881615] shadow-[0_0_20px_rgba(163,28,27,0.4)] border border-rose-400/30 text-white"
            icon={isSimulating ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          >
            {isSimulating ? 'Processing...' : 'Simulate Ingestion Run'}
          </WatermelonButton>
        </div>
      </div>

      {/* 3D Visual Flow Pipeline Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {steps.map((step) => {
          const isSelected = step.id === activeStep;
          const isPast = step.id < activeStep;

          return (
            <motion.div
              key={step.id}
              whileHover={{ y: -4 }}
              onClick={() => setActiveStep(step.id)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-36 ${
                isSelected
                  ? 'bg-gradient-to-b from-[#2D1212] via-[#1E1E1E] to-[#171717] border-[#A31C1B] shadow-[0_0_25px_rgba(163,28,27,0.35)] ring-1 ring-[#A31C1B]/50'
                  : isPast
                  ? 'bg-[#171717]/80 border-emerald-500/30 text-slate-300'
                  : 'bg-[#171717]/40 border-white/10 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                  0{step.id}
                </span>
                {isPast ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : isSelected ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#A31C1B]" />
                  </span>
                ) : null}
              </div>

              <div className="my-auto">
                <div
                  className={`p-2 rounded-xl w-fit mb-2 ${
                    isSelected
                      ? 'bg-[#A31C1B]/20 text-rose-400'
                      : isPast
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-white/5 text-slate-500'
                  }`}
                >
                  {step.icon}
                </div>
                <h4 className="text-xs font-bold text-white line-clamp-1">{step.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono line-clamp-1">{step.subtext}</p>
              </div>

              <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between border-t border-white/10 pt-1">
                <span>Latency</span>
                <span className="text-emerald-400">{step.duration}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Step Detail Card */}
      <WatermelonCard className="p-6 bg-[#1E1E1E]/90 border-white/10" glowColor="crimson">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#A31C1B]/20 text-rose-400 border border-[#A31C1B]/30">
              {currentStepData.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold text-white">
                  Stage {currentStepData.id}: {currentStepData.name}
                </h4>
                <WatermelonBadge variant="watermelon">ACTIVE INSPECTION</WatermelonBadge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{currentStepData.subtext}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs bg-[#171717] px-3 py-1.5 rounded-xl border border-white/10">
            <span className="text-slate-400">Target p95 Stage Latency:</span>
            <span className="text-emerald-400 font-semibold">{currentStepData.duration}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {currentStepData.details.map((detail, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-[#171717]/80 border border-white/10 flex items-start gap-2.5"
            >
              <div className="w-5 h-5 rounded-full bg-[#A31C1B]/20 text-rose-400 flex items-center justify-center text-xs font-mono shrink-0 mt-0.5">
                {idx + 1}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{detail}</p>
            </div>
          ))}
        </div>
      </WatermelonCard>
    </div>
  );
};

