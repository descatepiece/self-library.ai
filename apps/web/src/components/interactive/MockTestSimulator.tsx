import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileCheck2,
  CheckCircle,
  XCircle,
  Award,
  RotateCcw,
  Sparkles,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';
import { WatermelonButton } from '../ui/WatermelonButton';

interface Question {
  id: string;
  type: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  sourceId: string;
  doc: string;
  page: number;
}

const SAMPLE_QUESTIONS: Question[] = [
  {
    id: 'Q1',
    type: 'MCQ',
    question: 'Hooke’s Law ke according, elastic limits ke andar stress kiske directly proportional hota hai?',
    options: [
      'A. Temperature ke',
      'B. Strain (विकृति) ke',
      'C. Volume ke inversely',
      'D. Poisson’s ratio ke square ke',
    ],
    correctIndex: 1,
    explanation: 'Notes page 14 me Hooke’s Law clearly state karta hai: σ = E · ε (Stress is directly proportional to Strain).',
    topic: 'Elasticity & Material Mechanics',
    sourceId: 'S1',
    doc: 'Physics_Sem3_Elasticity.pdf',
    page: 14,
  },
  {
    id: 'Q2',
    type: 'MCQ',
    question: 'Typical engineering metals ke liye Poisson’s ratio (ν) ki range kya hoti hai?',
    options: [
      'A. 0.05 se 0.10',
      'B. 0.80 se 0.95',
      'C. 0.25 se 0.35',
      'D. 1.50 se 2.00',
    ],
    correctIndex: 2,
    explanation: 'Notes page 16 ke mutabiq standard metals ke liye Poisson’s ratio 0.25 se 0.35 ke beech oscillate karta hai.',
    topic: 'Material Constants',
    sourceId: 'S2',
    doc: 'Physics_Sem3_Elasticity.pdf',
    page: 16,
  },
];

export const MockTestSimulator: React.FC = () => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  const currentQ = SAMPLE_QUESTIONS[currentQIndex];

  const handleSelect = (idx: number) => {
    if (isSubmitted) return;
    setSelectedOption(idx);
  };

  const handleSubmit = () => {
    if (selectedOption === null) return;
    setIsSubmitted(true);
    if (selectedOption === currentQ.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentQIndex < SAMPLE_QUESTIONS.length - 1) {
      setCurrentQIndex((i) => i + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
    }
  };

  const handleReset = () => {
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setScore(0);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Top Test Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-watermelon-500/20 text-watermelon-400 border border-watermelon-500/30">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              AI Mock Test Generator (PRD F5 &amp; PROMPTS.md)
            </h3>
            <p className="text-xs text-slate-400">
              Generated solely from uploaded class notes • Verifier pass checked
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <WatermelonBadge variant="rind" pulse>
            VERIFIER PASS: OK
          </WatermelonBadge>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
            Score: {score} / {SAMPLE_QUESTIONS.length}
          </span>
        </div>
      </div>

      {/* Main Question Card */}
      <WatermelonCard className="p-6 sm:p-8" glowColor="pink">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-watermelon-400 bg-watermelon-500/10 px-2.5 py-1 rounded-md border border-watermelon-500/20">
              QUESTION {currentQIndex + 1} OF {SAMPLE_QUESTIONS.length}
            </span>
            <span className="text-xs font-mono text-slate-400">• {currentQ.topic}</span>
          </div>

          <div className="text-xs font-mono text-cyan-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            {currentQ.doc} (p.{currentQ.page})
          </div>
        </div>

        {/* Question Text */}
        <h4 className="text-base sm:text-lg font-semibold text-white leading-relaxed mb-6">
          {currentQ.question}
        </h4>

        {/* Options */}
        <div className="space-y-3 mb-6">
          {currentQ.options.map((opt, idx) => {
            const isChosen = selectedOption === idx;
            const isCorrect = idx === currentQ.correctIndex;

            let buttonStyle = 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300';
            if (isSubmitted) {
              if (isCorrect) {
                buttonStyle = 'bg-emerald-950/50 border-emerald-500 text-emerald-200 ring-1 ring-emerald-500';
              } else if (isChosen) {
                buttonStyle = 'bg-rose-950/50 border-rose-500 text-rose-200 ring-1 ring-rose-500';
              } else {
                buttonStyle = 'bg-slate-950/40 border-slate-900 text-slate-500 opacity-60';
              }
            } else if (isChosen) {
              buttonStyle = 'bg-watermelon-950/40 border-watermelon-500 text-white ring-1 ring-watermelon-500/60 shadow-[0_0_15px_rgba(244,63,94,0.2)]';
            }

            return (
              <button
                key={idx}
                disabled={isSubmitted}
                onClick={() => handleSelect(idx)}
                className={`w-full p-4 rounded-xl border text-left text-xs sm:text-sm transition-all flex items-center justify-between cursor-pointer ${buttonStyle}`}
              >
                <span>{opt}</span>
                {isSubmitted && isCorrect && <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />}
                {isSubmitted && isChosen && !isCorrect && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation & Source Verification box */}
        <AnimatePresence>
          {isSubmitted && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 mb-6 space-y-2 overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Verified Explanation (from your notes)
                </span>
                <span className="text-cyan-400">[{currentQ.sourceId}] Match</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">{currentQ.explanation}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Controls */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
          <WatermelonButton
            onClick={handleReset}
            variant="ghost"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Restart Test
          </WatermelonButton>

          {!isSubmitted ? (
            <WatermelonButton
              onClick={handleSubmit}
              disabled={selectedOption === null}
              variant="watermelon"
              size="md"
            >
              Submit Answer
            </WatermelonButton>
          ) : currentQIndex < SAMPLE_QUESTIONS.length - 1 ? (
            <WatermelonButton onClick={handleNext} variant="rind" size="md">
              Next Question &rarr;
            </WatermelonButton>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-emerald-400">Test Finished!</span>
              <WatermelonButton onClick={handleReset} variant="watermelon" size="sm">
                Retake
              </WatermelonButton>
            </div>
          )}
        </div>
      </WatermelonCard>
    </div>
  );
};

