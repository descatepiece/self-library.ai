import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  BookOpen,
  ShieldCheck,
  Languages,
  Layers,
  Sparkles,
  FileText,
  FileCode,
  Image,
  Database,
  CheckCircle2,
  Lock,
  Zap,
} from 'lucide-react';
import { WatermelonBadge } from '../ui/WatermelonBadge';
import { WatermelonButton } from '../ui/WatermelonButton';

export const Hero3DStage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'isometric' | 'exploded' | 'front'>('isometric');

  // Mouse coords for 3D gyro parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 90, damping: 22, mass: 0.8 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // Dynamic 3D rotation based on view mode and cursor
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [
    viewMode === 'isometric' ? 24 : viewMode === 'exploded' ? 38 : 8,
    viewMode === 'isometric' ? 12 : viewMode === 'exploded' ? 20 : -8,
  ]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [
    viewMode === 'isometric' ? -28 : viewMode === 'exploded' ? -35 : -12,
    viewMode === 'isometric' ? -10 : viewMode === 'exploded' ? -15 : 12,
  ]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Exploded spacing
  const layerSpacing = viewMode === 'exploded' ? 75 : 28;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[580px] lg:min-h-[640px] flex items-center justify-center overflow-hidden py-10 select-none"
    >
      {/* Dynamic Ambient Fluid Motion Orbs */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.25, 1.05, 1],
            x: [0, 45, -35, 0],
            y: [0, -30, 25, 0],
            rotate: [0, 45, 90, 0],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute w-[450px] h-[450px] bg-gradient-to-tr from-rose-600/20 via-emerald-600/15 to-transparent rounded-full blur-[100px]"
        />
        <motion.div
          animate={{
            scale: [1.1, 0.95, 1.2, 1.1],
            x: [0, -50, 40, 0],
            y: [0, 35, -25, 0],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute w-[520px] h-[520px] bg-gradient-to-br from-emerald-500/15 via-rose-500/10 to-teal-900/10 rounded-full blur-[120px]"
        />
      </div>

      {/* 3D Perspective Canvas with Motion.dev Continuous Levitation */}
      <div className="perspective-1500 relative w-full max-w-4xl h-[480px] flex items-center justify-center">
        <motion.div
          animate={{
            y: [-12, 12, -12],
            rotateZ: [-1, 1, -1],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
          }}
          className="relative w-[340px] sm:w-[430px] h-[370px] preserve-3d transition-transform duration-700 ease-out flex items-center justify-center"
        >
          {/* Base Grid Plate (Level 0) */}
          <motion.div
            style={{
              transform: `translateZ(-${layerSpacing * 2}px)`,
            }}
            className="absolute inset-0 rounded-3xl bg-[#171717]/95 border border-white/10 p-5 shadow-[0_30px_70px_rgba(0,0,0,0.8)] backdrop-blur-2xl flex flex-col justify-between"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-mono font-semibold text-slate-200">PGVECTOR (1024-DIM HNSW)</span>
              </div>
              <WatermelonBadge variant="rind" pulse>RLS ACTIVE</WatermelonBadge>
            </div>
            
            {/* Grid Vector Matrix simulation */}
            <div className="grid grid-cols-6 gap-2 my-auto py-2 opacity-70">
              {Array.from({ length: 24 }).map((_, i) => (
                <div
                  key={i}
                  className="h-5 rounded bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 flex items-center justify-center text-[9px] font-mono text-emerald-300"
                >
                  {(0.12 + (i * 0.037)).toFixed(2)}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-white/10">
              <span>Reciprocal Rank Fusion (top 30 + 30)</span>
              <span className="text-emerald-400">Score &gt; 0.35 Gate</span>
            </div>
          </motion.div>

          {/* Document Ingestion Layer (Level 1) */}
          <motion.div
            style={{
              transform: `translateZ(-${layerSpacing}px)`,
            }}
            className="absolute inset-4 rounded-3xl bg-gradient-to-br from-[#1E1E1E]/95 to-[#171717]/95 border border-white/10 p-5 shadow-2xl backdrop-blur-xl flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-mono font-bold text-slate-200">INGESTION ENGINE</span>
              </div>
              <span className="text-[11px] text-emerald-300 font-mono">ClamAV + OCR Sandbox</span>
            </div>

            <div className="flex items-center justify-around gap-2 my-auto">
              <div className="flex flex-col items-center p-2 rounded-xl bg-white/5 border border-white/10 w-20">
                <FileText className="w-6 h-6 text-rose-400 mb-1" />
                <span className="text-[10px] font-mono text-slate-300">PDF (PyMu)</span>
              </div>
              <div className="flex flex-col items-center p-2 rounded-xl bg-white/5 border border-white/10 w-20">
                <FileCode className="w-6 h-6 text-amber-400 mb-1" />
                <span className="text-[10px] font-mono text-slate-300">PPTX/DOCX</span>
              </div>
              <div className="flex flex-col items-center p-2 rounded-xl bg-white/5 border border-white/10 w-20">
                <Image className="w-6 h-6 text-emerald-400 mb-1" />
                <span className="text-[10px] font-mono text-slate-300">Handwritten</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                SHA256 Deduplication
              </span>
              <span className="font-mono text-xs text-emerald-300">400-700 tokens/chunk</span>
            </div>
          </motion.div>

          {/* Central Holographic Core: The Strict Grounded Knowledge Shield (Level 2) */}
          <motion.div
            style={{
              transform: `translateZ(0px)`,
            }}
            className="absolute inset-8 rounded-3xl bg-gradient-to-br from-[#2D1212]/95 via-[#1E1E1E]/95 to-[#06110C]/90 border-2 border-[#A31C1B]/60 p-6 shadow-[0_0_50px_rgba(163,28,27,0.35)] backdrop-blur-2xl flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#A31C1B]/20 border border-[#A31C1B]/50 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">STRICT GROUNDING</h3>
                  <p className="text-[10px] text-slate-400">Zero-Hallucination Policy</p>
                </div>
              </div>
              <WatermelonBadge variant="watermelon" pulse>
                STRICT LOCK
              </WatermelonBadge>
            </div>

            <div className="my-auto py-2 text-center">
              <p className="text-lg font-serif italic text-white/95 drop-shadow">
                "Meri notes, meri language, sirf mere notes se jawab."
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <span className="text-xs font-mono text-rose-200 bg-[#A31C1B]/20 px-2.5 py-1 rounded-md border border-[#A31C1B]/40">
                  Refusal: &ldquo;Ye tumhare notes me nahi mila&rdquo;
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-slate-300 flex items-center gap-1.5 font-mono">
                <Lock className="w-3.5 h-3.5 text-rose-400" />
                100% Private Data
              </span>
              <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                Citations [S1] Guaranteed
              </span>
            </div>
          </motion.div>

          {/* Floating Multilingual Orbit (Level 3 - in front) */}
          <motion.div
            animate={{
              y: [-8, 8, -8],
              x: [-4, 4, -4],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{
              transform: `translateZ(${layerSpacing * 1.2}px)`,
            }}
            className="absolute -top-7 -right-6 sm:-right-12 bg-[#121417]/95 border border-emerald-500/50 rounded-2xl p-3.5 shadow-[0_15px_35px_rgba(16,185,129,0.2)] backdrop-blur-xl flex items-center gap-3"
          >
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1">
                <span>Indic Multilingual</span>
                <span className="text-[10px] px-1 bg-emerald-500/20 text-emerald-300 rounded font-mono">5+</span>
              </div>
              <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                Hinglish • मराठी • ಕನ್ನಡ • हिंदी
              </div>
            </div>
          </motion.div>

          {/* Floating Speed & SLO Tag (Level 3 - bottom left) */}
          <motion.div
            animate={{
              y: [8, -8, 8],
              x: [4, -4, 4],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{
              transform: `translateZ(${layerSpacing * 1.4}px)`,
            }}
            className="absolute -bottom-7 -left-6 sm:-left-12 bg-[#121417]/95 border border-rose-500/50 rounded-2xl p-3.5 shadow-[0_15px_35px_rgba(225,29,72,0.2)] backdrop-blur-xl flex items-center gap-3"
          >
            <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">p95 Streaming Latency</div>
              <div className="text-[11px] text-emerald-400 font-mono font-semibold">
                &lt; 2s TTFT • &lt; 90s Ingestion
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Perspective Controller Pills */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#171717]/90 border border-white/10 p-1.5 rounded-full backdrop-blur-md z-20">
        <button
          onClick={() => setViewMode('isometric')}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
            viewMode === 'isometric'
              ? 'bg-[#A31C1B] text-white shadow-[0_0_15px_rgba(163,28,27,0.5)]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          3D Isometric
        </button>
        <button
          onClick={() => setViewMode('exploded')}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
            viewMode === 'exploded'
              ? 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.45)]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Exploded Layers
        </button>
        <button
          onClick={() => setViewMode('front')}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
            viewMode === 'front'
              ? 'bg-[#881615] text-white shadow-[0_0_15px_rgba(163,28,27,0.35)]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Frontal Focus
        </button>
      </div>
    </div>
  );
};

