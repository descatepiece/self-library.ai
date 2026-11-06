import React, { useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { Link } from 'wouter';
import { HighlighterStroke, MarginNote } from '../../components/ui/HighlighterElements';
import { Hero3DStage } from '../../components/3d/Hero3DStage';
import { springSoft, springSnappy, fadeUp } from '../../lib/motion';
import {
  FileText,
  Upload,
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  HelpCircle,
  ChevronDown,
  Layers,
  Languages,
  FileCheck2,
  BookOpen,
  Share2,
  Trash2,
  Check,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  // 1. Language Switcher State (Defaults to English for a polished international SaaS look)
  const [selectedLang, setSelectedLang] = useState<'english' | 'hinglish' | 'marathi' | 'hindi' | 'kannada'>('english');

  // 2. Mock Test Demo State
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [hasSubmittedTest, setHasSubmittedTest] = useState(false);

  // 3. FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // 4. Sticky Scroll Story Step
  const [activeStep, setActiveStep] = useState(1);

  const langContent = {
    hinglish: {
      headlinePrefix: 'Tumhare notes.',
      headlineMiddle: 'Tumhari language.',
      headlineHighlight: 'Sirf tumhare notes se jawab.',
      subtext: 'Apne class PDFs, PPTs aur handwritten notes upload karo. Hinglish me pucho, exact page citation ke saath jawab pao.',
      demoQuestion: 'Hooke’s Law kya hai aur Young’s Modulus ka formula batao?',
      demoAnswer: 'Page 14 ke mutabiq: Elastic limit ke andar Stress is directly proportional to Strain.',
      formula: 'σ = E • ε  (Stress = Young’s Modulus × Strain)',
      citation: 'Physics_Sem3.pdf • Page 14',
      refusalTitle: 'Jab concept notes me na ho:',
      refusalText: '“Ye information tumhare notes me nahi mili.” (No guessing)',
      ctaPrimary: 'Notes upload karo',
      ctaSecondary: 'Dekho kaise kaam karta hai',
    },
    marathi: {
      headlinePrefix: 'तुमच्या नोट्स.',
      headlineMiddle: 'तुमची भाषा.',
      headlineHighlight: 'फक्त तुमच्या नोट्समधून उत्तरे.',
      subtext: 'कॉलेजच्या PDF, PPT आणि हस्तलिखित नोट्स अपलोड करा. मराठीत विचारा आणि अचूक पानांच्या संदर्भासह उत्तरे मिळवा.',
      demoQuestion: 'हुकचा नियम (Hooke’s Law) काय आहे आणि त्याचे सूत्र स्पष्ट करा?',
      demoAnswer: 'पृष्ठ १४ नुसार: प्रत्यास्थता मर्यादेत ताण (Stress) हा विकृतीशी (Strain) थेट प्रमाणात असतो.',
      formula: 'σ = E • ε  (ताण = यंगचा मापांक × विकृती)',
      citation: 'Physics_Sem3.pdf • पृष्ठ १४',
      refusalTitle: 'माहिती नोट्समध्ये नसल्यास:',
      refusalText: '“माहिती तुमच्या नोट्समध्ये आढळली नाही.” (अंदाज नाही)',
      ctaPrimary: 'नोट्स अपलोड करा',
      ctaSecondary: 'कार्यपद्धती पहा',
    },
    hindi: {
      headlinePrefix: 'आपके नोट्स.',
      headlineMiddle: 'आपकी भाषा.',
      headlineHighlight: 'सिर्फ आपके नोट्स से सटीक जवाब.',
      subtext: 'अपनी परीक्षा की PDFs और स्लाइड्स अपलोड करें। हिंदी में पूछें और बिना किसी मनगढ़ंत उत्तर के सटीक पेज संदर्भ पाएं।',
      demoQuestion: 'हुक का नियम क्या है और यंग प्रत्यास्थता गुणांक का सूत्र क्या है?',
      demoAnswer: 'पेज 14 के अनुसार: प्रत्यास्थता सीमा के भीतर प्रतिबल विकृति के समानुपाती होता है।',
      formula: 'σ = E • ε  (प्रतिबल = E × विकृति)',
      citation: 'Physics_Sem3.pdf • पेज 14',
      refusalTitle: 'जब नोट्स में उत्तर न हो:',
      refusalText: '“यह जानकारी आपके नोट्स में नहीं मिली।” (कोई अनुमान नहीं)',
      ctaPrimary: 'नोट्स अपलोड करें',
      ctaSecondary: 'देखें कैसे काम करता है',
    },
    kannada: {
      headlinePrefix: 'ನಿಮ್ಮ ಟಿಪ್ಪಣಿಗಳು.',
      headlineMiddle: 'ನಿಮ್ಮ ಭಾಷೆ.',
      headlineHighlight: 'ಕೇವಲ ನಿಮ್ಮ ಟಿಪ್ಪಣಿಗಳಿಂದ ಉತ್ತರಗಳು.',
      subtext: 'ನಿಮ್ಮ ಅಧ್ಯಯನದ ನೋಟ್ಸ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ, ಕನ್ನಡದಲ್ಲೇ ಪ್ರಶ್ನೆ ಕೇಳಿ ಹಾಗೂ ನಿಖರ ಪುಟದ ಉಲ್ಲೇಖದೊಂದಿಗೆ ಉತ್ತರ ಪಡೆಯಿರಿ.',
      demoQuestion: 'ಹೂಕ್‌ನ ನಿಯಮ (Hooke’s Law) ಎಂದರೇನು ಮತ್ತು ಸೂತ್ರ ತಿಳಿಸಿ?',
      demoAnswer: 'ಪುಟ 14 ರ ಪ್ರಕಾರ: ಸ್ಥಿತಿಸ್ಥಾಪಕ ಮಿತಿಯೊಳಗೆ ಒತ್ತಡವು ವಿಕೃತಿಗೆ ನೇರ ಅನುಪಾತದಲ್ಲಿರುತ್ತದೆ.',
      formula: 'σ = E • ε  (ಒತ್ತಡ = ಯಂಗ್ ಮಾಡ್ಯುಲಸ್ × ವಿಕೃತಿ)',
      citation: 'Physics_Sem3.pdf • ಪುಟ 14',
      refusalTitle: 'ನೋಟ್ಸ್‌ನಲ್ಲಿ ಉತ್ತರ ಇಲ್ಲದಿದ್ದರೆ:',
      refusalText: '“ಈ ಮಾಹಿತಿ ನಿಮ್ಮ ಟಿಪ್ಪಣಿಗಳಲ್ಲಿ ದೊರೆತಿಲ್ಲ.”',
      ctaPrimary: 'ನೋಟ್ಸ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
      ctaSecondary: 'ಕಾರ್ಯವೈಖರಿ ನೋಡಿ',
    },
    english: {
      headlinePrefix: 'Your notes.',
      headlineMiddle: 'Your language.',
      headlineHighlight: 'Answers only from your material.',
      subtext: 'Upload your semester PDFs, slide decks, and handwritten pages once. Ask in your preferred language and get answers grounded with source citations.',
      demoQuestion: 'What is Hooke’s Law and the formula for Young’s Modulus?',
      demoAnswer: 'According to page 14: within elastic limits, stress is directly proportional to strain.',
      formula: 'σ = E • ε  (Stress = Young’s Modulus × Strain)',
      citation: 'Physics_Sem3.pdf • Page 14',
      refusalTitle: 'When not in notes:',
      refusalText: '“This information is not present in your notes.” (Zero guessing)',
      ctaPrimary: 'Upload your notes',
      ctaSecondary: 'See how it works',
    },
  };

  const currentCopy = langContent[selectedLang];

  const marqueeWords = [
    'नमस्ते', 'Hello', 'नमस्कार', 'ನಮಸ್ಕಾರ', 'Kasa aahat', 'Khamma Ghani', 'Sat Sri Akal', 'Vanakkam', 'Adaab',
  ];

  const stickySteps = [
    {
      step: 1,
      title: 'Upload your notes once',
      description: 'Drag in PDFs, lecture slides, DOCX files, or photos of your handwritten notebook. We process them into clean vector chunks in under 90s.',
      tag: 'Step 1: Ingestion',
    },
    {
      step: 2,
      title: 'Ask in any language',
      description: 'Ask doubts in conversational Hinglish, Marathi, Kannada, Hindi or English. The retrieval model reads English notes and responds in your query language.',
      tag: 'Step 2: Grounded Q&A',
    },
    {
      step: 3,
      title: 'Practice with mock tests',
      description: 'Auto-generate 5 to 20 question diagnostic mock tests directly from your syllabus with verified answer keys and weak-topic tracking.',
      tag: 'Step 3: Diagnostic Tests',
    },
    {
      step: 4,
      title: 'Revise & export clean notes',
      description: 'Produce concise 1-page summaries, flashcard bullet points, and formula sheets. Export ready to print as PDF or DOCX.',
      tag: 'Step 4: Clean Notes Studio',
    },
  ];

  const faqs = [
    {
      q: 'Does Self Library use my notes to train AI models?',
      a: 'Never. Your uploaded PDFs, PPTs and photos are stored in an isolated database protected by PostgreSQL Row-Level Security (RLS). They are never shared publicly, never sold, and never used to train base AI models.',
    },
    {
      q: 'What happens if a question isn’t in my uploaded notes?',
      a: 'In Strict Mode (which is on by default), Self Library explicitly tells you: “Ye information tumhare notes me nahi mili.” It will never fabricate an answer or pull hallucinated internet facts before your exams.',
    },
    {
      q: 'Which file formats can I upload?',
      a: 'We support PDF, PPTX, DOCX, TXT/MD, and images (JPG, PNG, WebP). Handwritten notes and whiteboard photos are automatically processed using OCR sandboxing.',
    },
    {
      q: 'Can I ask in Hinglish or regional languages?',
      a: 'Yes. Hinglish is our first-class citizen. You can also ask in Marathi, Hindi, Kannada, and English. Even if your textbook is in English, you can ask in Marathi and receive an explanation in Marathi with page citations.',
    },
    {
      q: 'Is Self Library free for college students?',
      a: 'Yes. The Free Student Plan provides 100 MB of study cloud storage, 10 files per library, and unlimited grounded Q&A. A Pro plan is available for students studying for competitive exams (UPSC, GATE) who need higher storage.',
    },
    {
      q: 'Can I delete my uploaded files and data anytime?',
      a: 'Yes. You have complete ownership. Clicking delete removes your original file, extracted text, and vector embeddings immediately and irreversibly from our servers.',
    },
  ];

  return (
    <div className="space-y-28 sm:space-y-36">
      {/* 1. HERO SECTION ("Paper, ink and a highlighter") */}
      <section className="relative pt-4 sm:pt-8 text-center space-y-6 max-w-4xl mx-auto">
        {/* Subtle handwritten tag */}
        <div className="flex items-center justify-center">
          <MarginNote note="strictly from your own material ✎" arrowPosition="right" />
        </div>

        {/* Word-by-word headline */}
        <h1 className="font-fraunces text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[var(--text)] leading-[1.18]">
          <span>{currentCopy.headlinePrefix} </span>
          <span>{currentCopy.headlineMiddle} </span>
          <HighlighterStroke className="font-medium text-[var(--text)]">
            {currentCopy.headlineHighlight}
          </HighlighterStroke>
        </h1>

        <p className="text-base sm:text-lg text-[var(--text-soft)] leading-relaxed max-w-2xl mx-auto font-sans">
          {currentCopy.subtext}
        </p>

        {/* Primary CTA and Secondary */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
          <Link href="/signup">
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={springSnappy}
              className="px-6 py-3 rounded-xl text-base font-medium bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm hover:opacity-95 transition-opacity flex items-center gap-2 cursor-pointer"
            >
              <span>{currentCopy.ctaPrimary}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
          <a href="#how-it-works">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-5 py-3 rounded-xl text-base font-medium border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              {currentCopy.ctaSecondary}
            </motion.button>
          </a>
        </div>

        {/* Honest Trust Badges */}
        <div className="pt-3 text-xs sm:text-sm text-[var(--text-soft)] flex flex-wrap items-center justify-center gap-4 sm:gap-7 font-sans">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" /> Free 100 MB study space
          </span>
          <span className="hidden sm:inline opacity-30">&bull;</span>
          <span className="flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[var(--accent-text)]" /> Notes stay 100% private
          </span>
          <span className="hidden sm:inline opacity-30">&bull;</span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[var(--primary)]" /> No outside hallucinations
          </span>
        </div>

        {/* Live Interactive Hero Demo Card (Slightly tilted -1deg for notebook craft) */}
        <motion.div
          initial={{ opacity: 0, y: 20, rotate: -1.2 }}
          animate={{ opacity: 1, y: 0, rotate: -0.8 }}
          transition={{ ...springSoft, delay: 0.15 }}
          className="mt-8 text-left p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_8px_30px_rgba(27,26,23,0.06)] relative overflow-hidden"
        >
          {/* Notebook binder ring simulation on top left */}
          <div className="absolute top-3 left-4 flex gap-1.5 opacity-40">
            <span className="w-2.5 h-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]" />
            <span className="w-2.5 h-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]" />
            <span className="w-2.5 h-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4 pt-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--primary)]" />
              <span className="font-fraunces text-sm font-semibold text-[var(--text)]">
                Live Study Notebook Demo
              </span>
              <span className="text-xs text-[var(--text-soft)]">({selectedLang.toUpperCase()})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--primary)] border border-[var(--border)]">
                Strict Grounding Active
              </span>
            </div>
          </div>

          {/* Dialogue demo */}
          <div className="space-y-4 pt-4 text-sm">
            {/* Student question */}
            <div className="flex flex-col items-end">
              <div className="bg-[var(--primary)] text-[var(--primary-fg)] px-4 py-3 rounded-2xl rounded-tr-xs max-w-lg shadow-sm">
                {currentCopy.demoQuestion}
              </div>
            </div>

            {/* AI Grounded Response */}
            <div className="flex flex-col items-start">
              <div className="bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] p-4 sm:p-5 rounded-2xl rounded-tl-xs max-w-2xl leading-relaxed space-y-3">
                <p>{currentCopy.demoAnswer}</p>
                <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-xs text-[var(--accent-text)]">
                  {currentCopy.formula}
                </div>
                <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface)] text-[var(--primary)] border border-[var(--border)] font-mono text-[11px]">
                    <FileText className="w-3.5 h-3.5" />
                    {currentCopy.citation}
                  </span>
                  <span className="text-[11px] text-[var(--text-soft)] italic">
                    {currentCopy.refusalText}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. PRESERVED 3D KNOWLEDGE CORE STAGE */}
      <section className="relative w-full max-w-5xl mx-auto -my-4">
        <Hero3DStage />
      </section>

      {/* 3. PROBLEM SECTION ("Notes everywhere" with Draggable Sticky Cards) */}
      <section id="problem" className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <MarginNote note="drag these notes around ↓" arrowPosition="bottom" />
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            Your study materials are scattered everywhere
          </h2>
          <p className="text-sm text-[var(--text-soft)] max-w-xl mx-auto">
            Class PDFs on WhatsApp, slide decks in Google Drive, photos of the whiteboard in your camera roll. Before exams, finding one formula takes 20 minutes.
          </p>
        </div>

        {/* 4 Draggable Note Cards */}
        <div className="relative min-h-[260px] sm:min-h-[220px] rounded-2xl bg-[var(--surface-2)]/60 border border-[var(--border)] p-4 sm:p-6 flex flex-wrap items-center justify-center gap-4 overflow-hidden">
          {[
            { id: 1, title: 'Unit_3_Calculus.pdf', type: 'WhatsApp PDF', rotate: -2, note: 'Professor’s derivation slides' },
            { id: 2, title: 'IMG_4821_Board.jpg', type: 'Camera Photo', rotate: 1.5, note: 'Whiteboard notes from Friday' },
            { id: 3, title: 'Sem4_Thermodynamics.pptx', type: 'Drive Deck', rotate: -1, note: '120 slides before midterms' },
            { id: 4, title: 'Handwritten_Organic.png', type: 'Friend’s Notes', rotate: 2, note: 'Photocopied diagram sheet' },
          ].map((card) => (
            <motion.div
              key={card.id}
              drag
              dragConstraints={{ left: -30, right: 30, top: -20, bottom: 20 }}
              dragElastic={0.2}
              whileDrag={{ scale: 1.05, zIndex: 20, cursor: 'grabbing' }}
              initial={{ rotate: card.rotate }}
              whileHover={{ rotate: 0, scale: 1.02 }}
              className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-sm w-56 text-left cursor-grab select-none"
            >
              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)] pb-1.5 border-b border-[var(--border)]">
                <span>{card.type}</span>
                <span className="font-mono">#0{card.id}</span>
              </div>
              <h4 className="font-medium text-xs text-[var(--text)] pt-2 truncate">{card.title}</h4>
              <p className="text-[11px] text-[var(--text-soft)] pt-1">{card.note}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS (Sticky 4-Step Story: Upload, Ask, Test, Revise) */}
      <section id="how-it-works" className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--primary)] font-semibold">
            Simple 4-Step Study Cycle
          </span>
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            How Self Library works
          </h2>
          <p className="text-sm text-[var(--text-soft)] max-w-lg mx-auto">
            From raw documents to exam-ready confidence without confusing internet chatbots.
          </p>
        </div>

        {/* Step tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-[var(--border)] pb-2">
          {stickySteps.map((step) => (
            <button
              key={step.step}
              onClick={() => setActiveStep(step.step)}
              className={`text-left p-3 rounded-xl transition-all cursor-pointer ${
                activeStep === step.step
                  ? 'bg-[var(--surface)] border border-[var(--border)] shadow-sm'
                  : 'hover:bg-[var(--surface-2)]'
              }`}
            >
              <span className="text-[11px] font-mono text-[var(--text-soft)] block">Step 0{step.step}</span>
              <span className={`text-xs sm:text-sm font-fraunces font-medium block truncate ${
                activeStep === step.step ? 'text-[var(--primary)]' : 'text-[var(--text)]'
              }`}>
                {step.title.split(' ')[0]} {step.title.split(' ')[1]}
              </span>
            </button>
          ))}
        </div>

        {/* Active step display panel */}
        <motion.div
          key={activeStep}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springSoft}
          className="p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between text-xs font-mono text-[var(--primary)]">
            <span>{stickySteps[activeStep - 1].tag}</span>
            <span>0{activeStep} / 04</span>
          </div>
          <h3 className="font-fraunces text-xl font-semibold text-[var(--text)]">
            {stickySteps[activeStep - 1].title}
          </h3>
          <p className="text-sm text-[var(--text-soft)] leading-relaxed max-w-2xl">
            {stickySteps[activeStep - 1].description}
          </p>
        </motion.div>
      </section>

      {/* 5. ONLY FROM YOUR NOTES (Side-by-side comparison: Normal AI vs Self Library) */}
      <section className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            Only from your notes: The Grounding Guarantee
          </h2>
          <p className="text-sm text-[var(--text-soft)] max-w-xl mx-auto">
            General chatbots guess from the internet. Self Library checks your pages first and says no when it’s absent.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          {/* Normal Chatbot */}
          <div className="p-5 rounded-2xl bg-[var(--surface-2)]/50 border border-[var(--border)] space-y-3 opacity-80">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <span className="font-medium text-[var(--text-soft)]">Standard Public Chatbot</span>
              <span className="text-[11px] text-[var(--accent-text)]">Frequent Hallucination</span>
            </div>
            <p className="italic text-[var(--text-soft)]">
              &ldquo;Hooke's Law states stress is proportional to strain. Here is also an unverified internet Wikipedia derivation with complex notations your professor didn't teach...&rdquo;
            </p>
            <div className="text-[11px] text-[var(--text-soft)] pt-2 border-t border-[var(--border)]">
              ❌ No page citations &bull; Outside terminology &bull; Risky for syllabus exams
            </div>
          </div>

          {/* Self Library */}
          <div className="p-5 rounded-2xl bg-[var(--surface)] border-2 border-[var(--primary)] shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <span className="font-fraunces font-semibold text-[var(--primary)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" /> Self Library Strict Grounding
              </span>
              <span className="text-[11px] font-mono text-[var(--primary)] bg-[var(--primary)]/10 px-2 py-0.5 rounded">
                Verified
              </span>
            </div>
            <p className="text-[var(--text)] font-sans leading-relaxed">
              &ldquo;According to slide 14 of your Physics deck, Hooke's Law formula is σ = E • ε. If asked about a topic not in your slides, the answer is: <span className="font-medium text-[var(--accent-text)]">‘Ye tumhare notes me nahi mila.’</span>&rdquo;
            </p>
            <div className="text-[11px] text-[var(--primary)] pt-2 border-t border-[var(--border)] flex items-center gap-1.5 font-medium">
              <Check className="w-3.5 h-3.5" /> Exact file &amp; page citation [S1] &bull; 0% Hallucinations
            </div>
          </div>
        </div>
      </section>

      {/* 6. EVERY LANGUAGE (Marquee + Live Multilingual Switcher) */}
      <section id="languages" className="space-y-6 max-w-4xl mx-auto">
        <div className="text-center space-y-2">
          <MarginNote note="click to switch language ↓" arrowPosition="bottom" />
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            Ask in the language you actually study in
          </h2>
          <p className="text-sm text-[var(--text-soft)]">
            Hinglish is our first-class voice. Marathi, Hindi, and Kannada are supported natively.
          </p>
        </div>

        {/* Multilingual Marquee loop */}
        <div className="w-full overflow-hidden py-2 border-y border-[var(--border)] select-none">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="flex gap-8 whitespace-nowrap text-sm font-fraunces text-[var(--text-soft)]"
          >
            {[...marqueeWords, ...marqueeWords].map((word, idx) => (
              <span key={idx} className="flex items-center gap-4">
                <span>{word}</span>
                <span className="opacity-30">&bull;</span>
              </span>
            ))}
          </motion.div>
        </div>

        {/* Language Tabs */}
        <div className="flex items-center justify-center gap-2 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] max-w-lg mx-auto">
          {(
            [
              { id: 'english', label: 'English (Default)' },
              { id: 'hinglish', label: 'Hinglish' },
              { id: 'marathi', label: 'मराठी' },
              { id: 'hindi', label: 'हिन्दी' },
              { id: 'kannada', label: 'ಕನ್ನಡ' },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              onClick={() => setSelectedLang(l.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedLang === l.id
                  ? 'bg-[var(--surface)] text-[var(--primary)] font-semibold shadow-xs'
                  : 'text-[var(--text-soft)] hover:text-[var(--text)]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* 7. MOCK TESTS (Interactive 3-question mini test) */}
      <section id="mock-tests" className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            Auto-Scored Mock Tests
          </h2>
          <p className="text-sm text-[var(--text-soft)]">
            Turn your study notes into realistic diagnostic practice tests with citations.
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-sm space-y-5">
          <div className="flex items-center justify-between text-xs border-b border-[var(--border)] pb-3">
            <span className="font-fraunces font-semibold text-[var(--text)]">Sample Diagnostic Question</span>
            <span className="text-[var(--primary)] font-mono">Source: Physics_Sem3.pdf (p.14)</span>
          </div>

          <p className="text-sm font-medium text-[var(--text)]">
            Under Hooke's Law, what is the constant ratio of Stress to Strain within elastic limits called?
          </p>

          <div className="space-y-2">
            {[
              { id: 0, text: 'A. Poisson’s Ratio' },
              { id: 1, text: 'B. Young’s Modulus of Elasticity (Correct)' },
              { id: 2, text: 'C. Bulk Viscosity' },
              { id: 3, text: 'D. Shear Plasticity' },
            ].map((option) => (
              <motion.button
                key={option.id}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSelectedAnswer(option.id);
                  setHasSubmittedTest(true);
                }}
                className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer ${
                  selectedAnswer === option.id
                    ? option.id === 1
                      ? 'bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)] font-semibold'
                      : 'bg-red-500/10 border-red-400 text-red-600'
                    : 'bg-[var(--surface-2)]/50 border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-2)]'
                }`}
              >
                {option.text}
              </motion.button>
            ))}
          </div>

          {hasSubmittedTest && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-lg bg-[var(--surface-2)] text-xs text-[var(--text-soft)] border border-[var(--border)]"
            >
              {selectedAnswer === 1 ? (
                <span className="text-[var(--primary)] font-medium">✓ Correct! Young’s Modulus measures stiffness. Citations verified from slide 14.</span>
              ) : (
                <span className="text-red-500">Incorrect. Option B is verified on page 14 of your syllabus notes.</span>
              )}
            </motion.div>
          )}
        </div>
      </section>

      {/* 8. PRIVACY AND TRUST PROMISES */}
      <section className="max-w-4xl mx-auto p-8 rounded-2xl bg-[var(--surface-2)]/60 border border-[var(--border)] space-y-6">
        <div className="text-center space-y-1">
          <h2 className="font-fraunces text-2xl font-semibold text-[var(--text)]">
            Privacy in plain language
          </h2>
          <p className="text-sm text-[var(--text-soft)]">No hidden fine print. Here is our direct commitment to you.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text)]">1. Private by default</h4>
            <p className="text-[var(--text-soft)]">Your notes are locked to your account with PostgreSQL Row-Level Security.</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text)]">2. Never used to train AI</h4>
            <p className="text-[var(--text-soft)]">Your uploaded papers and summaries are never fed into foundation model training data.</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text)]">3. Delete anytime</h4>
            <p className="text-[var(--text-soft)]">Deleting a note erases the file, text chunks, and vector embeddings immediately.</p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text)]">4. You own your files</h4>
            <p className="text-[var(--text-soft)]">Export your generated flashcards, formula sheets, and mock tests as clean PDF or DOCX.</p>
          </div>
        </div>
      </section>

      {/* 9. FREQUENTLY ASKED QUESTIONS ACCORDION */}
      <section id="faq" className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h2 className="font-fraunces text-2xl sm:text-3xl font-semibold text-[var(--text)]">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[var(--text-soft)]">Honest answers to common questions.</p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = activeFaq === index;
            return (
              <div
                key={index}
                className="rounded-xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setActiveFaq(isOpen ? null : index)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--surface-2)]/40"
                >
                  <span className="text-sm font-medium text-[var(--text)] font-fraunces">{faq.q}</span>
                  <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown className="w-4 h-4 text-[var(--text-soft)] shrink-0" />
                  </motion.div>
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-[var(--text-soft)] leading-relaxed border-t border-[var(--border)] pt-3 font-sans">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. FINAL CALL TO ACTION */}
      <section className="max-w-3xl mx-auto text-center space-y-5 p-8 sm:p-12 rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-sm">
        <h2 className="font-fraunces text-2xl sm:text-4xl font-normal text-[var(--text)] tracking-tight">
          Ready to study with clarity?
        </h2>
        <p className="text-sm sm:text-base text-[var(--text-soft)] max-w-xl mx-auto font-sans">
          Upload your semester notes once. Ask questions in your mother tongue, grounded strictly in your syllabus.
        </p>
        <div className="pt-2 flex justify-center">
          <Link href="/signup">
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={springSnappy}
              className="px-6 py-3 rounded-xl text-base font-medium bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm hover:opacity-95 transition-opacity flex items-center gap-2 cursor-pointer"
            >
              <span>Notes upload karo</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
        </div>
      </section>
    </div>
  );
};
