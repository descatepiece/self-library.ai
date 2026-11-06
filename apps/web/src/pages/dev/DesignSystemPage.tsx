import React, { useState } from 'react';
import { useAppTheme } from '../../context/ThemeContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { FileRow } from '../../components/shared/FileRow';
import { CitationChip } from '../../components/ui/CitationChip';
import { NotInNotesCard } from '../../components/ui/NotInNotesCard';
import { OptionButton } from '../../components/ui/OptionButton';
import { HighlighterStroke, MarginNote } from '../../components/ui/HighlighterElements';
import {
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Languages,
  BookOpen,
} from 'lucide-react';

export const DesignSystemPage: React.FC = () => {
  const { isDark, toggleTheme } = useAppTheme();
  const [selectedMockOption, setSelectedMockOption] = useState<number | null>(1);
  const [activeLangTab, setActiveLangTab] = useState<'hinglish' | 'marathi' | 'hindi' | 'kannada' | 'english'>('hinglish');

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] p-6 sm:p-10 space-y-12 max-w-5xl mx-auto font-sans">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <span className="text-xs font-mono text-[var(--primary)] uppercase tracking-wider font-semibold">
            Internal Dev Environment
          </span>
          <h1 className="font-fraunces text-3xl font-semibold text-[var(--text)]">
            Self Library In-App Design System
          </h1>
          <p className="text-sm text-[var(--text-soft)]">
            Theme tokens: "Paper, ink and a highlighter" (WCAG AA Compliant)
          </p>
        </div>

        <button
          onClick={toggleTheme}
          className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-sm flex items-center gap-2 cursor-pointer shadow-1"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-emerald-600" />}
          <span>Toggle Mode ({isDark ? 'Dark Mode' : 'Light Mode'})</span>
        </button>
      </div>

      {/* 1. Surfaces & Tokens Palette Preview */}
      <section className="space-y-4">
        <h2 className="font-fraunces text-xl font-semibold text-[var(--text)]">
          1. Color Tokens &amp; Surfaces
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--border)] space-y-1">
            <span className="font-mono font-semibold block text-[var(--text)]">--bg</span>
            <span className="text-[var(--text-soft)]">Canvas Background</span>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1 shadow-1">
            <span className="font-mono font-semibold block text-[var(--text)]">--surface</span>
            <span className="text-[var(--text-soft)]">Cards / Panels</span>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1">
            <span className="font-mono font-semibold block text-[var(--text)]">--surface-2</span>
            <span className="text-[var(--text-soft)]">Sidebar / Subtle</span>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface-3)] border border-[var(--border)] space-y-1">
            <span className="font-mono font-semibold block text-[var(--text)]">--surface-3</span>
            <span className="text-[var(--text-soft)]">Hover / Tracks</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
          <div className="p-3 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-medium">
            --primary: Library Green
          </div>
          <div className="p-3 rounded-lg bg-[var(--highlight)] text-[#1B1A17] font-medium">
            --highlight: Highlighter
          </div>
          <div className="p-3 rounded-lg bg-[var(--success-soft)] text-[var(--success)] border border-[var(--success)]/30 font-medium">
            --success: Verified State
          </div>
          <div className="p-3 rounded-lg bg-[var(--info-soft)] text-[var(--info)] border border-[var(--info)]/30 font-medium">
            --info: Honest Refusal
          </div>
        </div>
      </section>

      {/* 2. File Status Rows */}
      <section className="space-y-4">
        <h2 className="font-fraunces text-xl font-semibold text-[var(--text)]">
          2. File Rows &amp; Processing Statuses
        </h2>
        <div className="space-y-2.5">
          <FileRow
            id="f1"
            name="Physics_Semester3_FinalNotes.pdf"
            size="4.2 MB"
            status="ready"
            pageCount={34}
            detectedLanguage="English / Hinglish"
          />
          <FileRow
            id="f2"
            name="Thermodynamics_Derivation_Slides.pptx"
            size="12.8 MB"
            status="processing"
          />
          <FileRow
            id="f3"
            name="Handwritten_Notes_Page_12.jpg"
            size="1.1 MB"
            status="failed"
            failureReason="Image too blurry for OCR extraction. Please re-upload with better lighting."
            onRetry={() => alert('Retrying ingestion')}
          />
        </div>
      </section>

      {/* 3. Citation Chips & Not-In-Notes Honest Refusal */}
      <section className="space-y-4">
        <h2 className="font-fraunces text-xl font-semibold text-[var(--text)]">
          3. Chat UI: Citation Chips &amp; Honest Refusal
        </h2>
        <div className="p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
          <div className="text-sm text-[var(--text)] leading-relaxed">
            According to page 14 of your notes, Hooke’s Law states that stress is directly proportional to strain:{' '}
            <CitationChip id="1" fileName="Physics_Sem3.pdf" page={14} snippet="σ = E • ε within elastic limit" />{' '}
            and the constant of proportionality is called Young's Modulus of Elasticity.{' '}
            <CitationChip id="2" fileName="Physics_Sem3.pdf" page={15} />
          </div>

          <NotInNotesCard
            message="Ye information tumhare uploaded notes me nahi mila."
            suggestedFile="Physics_Sem3.pdf"
            suggestedTopic="Fluid Mechanics / Bernoulli Theorem"
          />
        </div>
      </section>

      {/* 4. Mock Test Question & Options */}
      <section className="space-y-4">
        <h2 className="font-fraunces text-xl font-semibold text-[var(--text)]">
          4. Mock Test Question Card
        </h2>
        <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between text-xs text-[var(--text-soft)] border-b border-[var(--border)] pb-2 font-mono">
            <span>Question 01 of 10</span>
            <span className="text-[var(--primary)]">Source: Physics_Sem3.pdf (p.14)</span>
          </div>

          <h3 className="font-fraunces text-base font-medium text-[var(--text)]">
            What is the ratio of tensile stress to tensile strain called within elastic limits?
          </h3>

          <div className="space-y-2">
            <OptionButton
              id={0}
              label="A"
              text="Poisson’s Ratio"
              status={selectedMockOption === 0 ? 'wrong' : 'default'}
              onClick={() => setSelectedMockOption(0)}
            />
            <OptionButton
              id={1}
              label="B"
              text="Young’s Modulus of Elasticity (Verified)"
              status={selectedMockOption === 1 ? 'correct' : 'default'}
              onClick={() => setSelectedMockOption(1)}
            />
            <OptionButton
              id={2}
              label="C"
              text="Bulk Modulus"
              status="default"
              onClick={() => setSelectedMockOption(2)}
            />
          </div>
        </div>
      </section>

      {/* 5. Multilingual Rendering Across 5 Languages */}
      <section className="space-y-4">
        <h2 className="font-fraunces text-xl font-semibold text-[var(--text)]">
          5. Indic Multilingual Rendering (No Clapped Matras)
        </h2>
        <div className="flex gap-2 border-b border-[var(--border)] pb-2">
          {(['hinglish', 'marathi', 'hindi', 'kannada', 'english'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setActiveLangTab(lang)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                activeLangTab === lang
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'text-[var(--text-soft)] hover:bg-[var(--surface-2)]'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm leading-relaxed">
          {activeLangTab === 'hinglish' && (
            <p className="font-sans">Hooke's law ke mutabiq elastic limit ke andar stress directly proportional strain hota hai.</p>
          )}
          {activeLangTab === 'marathi' && (
            <p className="font-devanagari leading-[1.75]">प्रत्यास्थता मर्यादेत ताण (Stress) हा विकृतीशी (Strain) थेट प्रमाणात असतो. (मराठी फॉन्ट स्पष्ट व सुवाच्य आहे)</p>
          )}
          {activeLangTab === 'hindi' && (
            <p className="font-devanagari leading-[1.75]">प्रत्यास्थता सीमा के भीतर प्रतिबल विकृति के समानुपाती होता है। (हिंदी लिपि पूर्णतः समर्थित है)</p>
          )}
          {activeLangTab === 'kannada' && (
            <p className="font-kannada leading-[1.75]">ಸ್ಥಿತಿಸ್ಥಾಪಕ ಮಿತಿಯೊಳಗೆ ಒತ್ತಡವು ವಿಕೃತಿಗೆ ನೇರ ಅನುಪಾತದಲ್ಲಿರುತ್ತದೆ. (ಕನ್ನಡ ಅಕ್ಷರಗಳು ಸ್ಪಷ್ಟವಾಗಿವೆ)</p>
          )}
          {activeLangTab === 'english' && (
            <p className="font-sans">Within elastic limits, stress is directly proportional to strain according to page 14.</p>
          )}
        </div>
      </section>
    </div>
  );
};

