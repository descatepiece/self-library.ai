import React from 'react';
import { motion } from 'motion/react';
import {
  Users,
  CreditCard,
  Milestone,
  GraduationCap,
  Sparkles,
  Check,
  Languages,
  BookOpen,
} from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';
import { WatermelonButton } from '../ui/WatermelonButton';

export const ProductStrategyView: React.FC = () => {
  const personas = [
    {
      title: 'College Student (Hinglish)',
      need: 'Fast answers, quick revision before semester exams from PPTs and professor handouts.',
      quote: 'Bhai kal exam hai, bas professor ke slide 12 se formula samjha de!',
      tag: 'Core Demographic',
    },
    {
      title: 'Regional-Medium Student',
      need: 'Ask doubts in Marathi, Kannada, or Hindi even if college notes are in English.',
      quote: 'इंग्रजी नोट्स आहेत पण समजायला मराठीत स्पष्टीकरण हवे आहे.',
      tag: 'Indic Language First',
    },
    {
      title: 'Competitive Exam Aspirant',
      need: 'Large notes collection (UPSC/GATE), regular mock tests, weak-topic analytics.',
      quote: '100+ pages of handwritten notes turned into custom practice tests.',
      tag: 'Power Learner',
    },
    {
      title: 'Teacher / Private Tutor',
      need: 'Convert own lesson notes into printable question papers and clean study guides.',
      quote: 'Generate a 15-question verified MCQ test with answer key in 30 seconds.',
      tag: 'Educator',
    },
  ];

  const plans = [
    {
      name: 'Free Tier',
      price: '₹0',
      period: 'forever',
      desc: 'Ideal for getting started with semester exams',
      badge: 'POPULAR',
      features: [
        '3 Study Libraries',
        '100 MB Storage',
        '30 Grounded Questions / day',
        '5 AI Mock Tests / month',
        'PDF Export (with subtle watermark)',
        '50 OCR Pages / month',
      ],
      cta: 'Start Studying Free',
      variant: 'glass' as const,
    },
    {
      name: 'Pro Student',
      price: '₹149',
      period: 'per month',
      desc: 'Unlimited power for aspirants and serious college students',
      badge: 'ALL ACCESS',
      features: [
        'Unlimited Study Libraries',
        '5 GB High-Speed Storage',
        '500 Questions / day (p95 < 2s)',
        'Unlimited AI Mock Tests',
        'Clean Watermark-Free Export (PDF/DOCX)',
        '1,000 OCR Pages / month',
        'Priority GPU Ingestion Queue',
      ],
      cta: 'Upgrade to Pro',
      variant: 'watermelon' as const,
    },
  ];

  const roadmapPhases = [
    {
      phase: 'Phase 0: Prototype',
      time: 'Weeks 1-2',
      scope: 'Single-user PDF upload, chunking, BGE-M3 embedding, grounded Q&A with [S#] citations.',
      status: 'Completed',
    },
    {
      phase: 'Phase 1: MVP',
      time: 'Weeks 3-8',
      scope: 'Supabase Auth, Libraries, PPTX/DOCX/OCR, Hinglish & Hindi support, MCQ mock test engine, RLS.',
      status: 'Current Focus',
    },
    {
      phase: 'Phase 2: Beta',
      time: 'Weeks 9-14',
      scope: 'Marathi & Kannada launch, weak-topic analytics, flashcard generation, Razorpay/Stripe, PWA offline shell.',
      status: 'Upcoming',
    },
    {
      phase: 'Phase 3: Launch',
      time: 'Weeks 15-20',
      scope: 'OWASP ZAP pen-test, k6 500-user load testing, public status page, teacher classroom plans.',
      status: 'Upcoming',
    },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      {/* Target Personas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Target User Personas (PRD.md Section 3)
          </h3>
          <WatermelonBadge variant="rind">STUDENT-CENTRIC</WatermelonBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {personas.map((p, idx) => (
            <WatermelonCard key={idx} className="p-5" glowColor="emerald">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold text-white">{p.title}</h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {p.tag}
                </span>
              </div>
              <p className="text-xs text-slate-300 mb-3">{p.need}</p>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs italic text-slate-400 font-serif">
                &ldquo;{p.quote}&rdquo;
              </div>
            </WatermelonCard>
          ))}
        </div>
      </div>

      {/* Pricing Models */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-watermelon-400" />
            Pricing Strategy (PRD.md Section 9)
          </h3>
          <WatermelonBadge variant="watermelon">ACCESSIBLE FOR INDIA</WatermelonBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map((plan, idx) => (
            <WatermelonCard
              key={idx}
              className={`p-6 sm:p-8 flex flex-col justify-between ${
                plan.variant === 'watermelon' ? 'border-watermelon-500/50 shadow-[0_0_35px_rgba(244,63,94,0.25)]' : ''
              }`}
              glowColor={plan.variant === 'watermelon' ? 'pink' : 'none'}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-bold text-white">{plan.name}</h4>
                  <WatermelonBadge variant={plan.variant === 'watermelon' ? 'watermelon' : 'slate'}>
                    {plan.badge}
                  </WatermelonBadge>
                </div>

                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl font-mono font-extrabold text-white">{plan.price}</span>
                  <span className="text-xs text-slate-400 font-mono">/{plan.period}</span>
                </div>
                <p className="text-xs text-slate-400 mb-6">{plan.desc}</p>

                <div className="space-y-2.5 mb-8">
                  {plan.features.map((feat, fIdx) => (
                    <div key={fIdx} className="text-xs text-slate-300 flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <WatermelonButton variant={plan.variant} size="lg" className="w-full">
                {plan.cta}
              </WatermelonButton>
            </WatermelonCard>
          ))}
        </div>
      </div>

      {/* Product Roadmap Timeline */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Milestone className="w-4 h-4 text-cyan-400" />
            Product Roadmap &amp; Release Milestones (PRD.md Section 10)
          </h3>
          <WatermelonBadge variant="cyan">PHASED EXECUTION</WatermelonBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roadmapPhases.map((phase, idx) => (
            <WatermelonCard key={idx} className="p-4" glowColor="cyan">
              <div className="flex items-center justify-between text-[11px] font-mono text-cyan-400 mb-2">
                <span>{phase.time}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    phase.status === 'Completed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : phase.status === 'Current Focus'
                      ? 'bg-watermelon-500/20 text-watermelon-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {phase.status}
                </span>
              </div>
              <h4 className="text-xs font-bold text-white mb-2">{phase.phase}</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">{phase.scope}</p>
            </WatermelonCard>
          ))}
        </div>
      </div>
    </div>
  );
};

