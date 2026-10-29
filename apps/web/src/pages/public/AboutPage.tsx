import React from 'react';
import { Link } from 'wouter';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { BookOpen, ShieldCheck, Heart, ArrowRight } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-12 max-w-3xl mx-auto">
      <div className="space-y-3">
        <Badge variant="neutral">About the Project</Badge>
        <h1 className="text-2xl sm:text-4xl font-semibold text-app-ink tracking-tight">
          Why we built Self Library
        </h1>
        <p className="text-sm text-app-ink-secondary leading-relaxed font-serif italic text-lg">
          &ldquo;Meri notes, meri language, sirf mere notes se jawab.&rdquo;
        </p>
      </div>

      <div className="space-y-6 text-xs sm:text-sm text-app-ink leading-relaxed">
        <p>
          Students in India study from notes scattered across classroom PDFs, professor PPT presentations, phone camera photos of whiteboards, and handwritten exercise copies.
        </p>

        <p>
          When exams approach, searching through hundreds of pages is painfully slow. General chatbots (like ChatGPT) answer from the broad public internet, frequently hallucinating formulas or bringing outside concepts that contradict the specific curriculum taught in class. Furthermore, most existing educational tools are English-first, whereas Indian students naturally think and study in <strong>Hinglish, Hindi, Marathi, Kannada</strong>, and other mother tongues.
        </p>

        <div className="p-6 rounded-xl bg-app-surface border border-app-border space-y-3">
          <h3 className="font-semibold text-app-ink text-sm">Our Core Rules:</h3>
          <ul className="space-y-2 text-xs text-app-ink-secondary">
            <li><strong>1. Strict Grounding:</strong> Answers are retrieved exclusively from the student's uploaded notes with page citations.</li>
            <li><strong>2. Zero Hallucination:</strong> If an answer is not in the notes, the assistant says so plainly and never invents facts.</li>
            <li><strong>3. Multilingual First-Class:</strong> Ask in your mother tongue; receive answers grounded in your material.</li>
            <li><strong>4. Absolute Privacy:</strong> User notes are private, encrypted at rest, and never used to train foundation models.</li>
          </ul>
        </div>

        <p>
          Self Library is engineered to be a focused study companion: calm, quiet, reliable, and completely free of noisy gamification or AI gimmicks.
        </p>
      </div>

      <div className="pt-4 border-t border-app-border flex items-center justify-between">
        <Link href="/" className="text-xs text-app-ink-secondary hover:text-app-ink">
          &larr; Back to Home
        </Link>
        <Link href="/signup">
          <Button variant="primary" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
            Create Free Account
          </Button>
        </Link>
      </div>
    </div>
  );
};

