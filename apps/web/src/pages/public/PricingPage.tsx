import React from 'react';
import { Link } from 'wouter';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Check, ShieldCheck, HelpCircle } from 'lucide-react';

export const PricingPage: React.FC = () => {
  return (
    <div className="space-y-16 max-w-4xl mx-auto">
      <div className="text-center space-y-3">
        <Badge variant="accent">Honest &amp; Affordable Pricing</Badge>
        <h1 className="text-2xl sm:text-4xl font-semibold text-app-ink tracking-tight">
          Simple plans built for students
        </h1>
        <p className="text-xs sm:text-sm text-app-ink-secondary max-w-lg mx-auto leading-relaxed">
          Start studying completely free. Upgrade only when preparing for intensive entrance exams with massive notes collections.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Plan */}
        <div className="p-6 sm:p-8 rounded-xl bg-app-surface border border-app-border shadow-subtle flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-app-ink">Free Student</h3>
              <Badge variant="neutral">Starter</Badge>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono text-app-ink">₹0</span>
              <span className="text-xs text-app-ink-secondary font-mono">/ forever</span>
            </div>

            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Designed for individual semester revision from slides and handouts.
            </p>

            <ul className="space-y-2.5 text-xs text-app-ink pt-2 border-t border-app-border">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>3 Study Libraries</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>100 MB Private Storage</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>30 Grounded Questions / day</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>5 Auto-Scored Mock Tests / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>50 OCR Pages / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>PDF Export (with subtle study watermark)</span>
              </li>
            </ul>
          </div>

          <Link href="/signup">
            <Button variant="secondary" size="md" className="w-full">
              Get Started Free
            </Button>
          </Link>
        </div>

        {/* Pro Plan */}
        <div className="p-6 sm:p-8 rounded-xl bg-app-surface border border-accent shadow-card flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-app-ink">Pro Aspirant</h3>
              <Badge variant="accent">All-Access</Badge>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono text-app-ink">₹149</span>
              <span className="text-xs text-app-ink-secondary font-mono">/ month</span>
            </div>

            <p className="text-xs text-app-ink-secondary leading-relaxed">
              Unrestricted access for UPSC, GATE, and competitive exam preparation.
            </p>

            <ul className="space-y-2.5 text-xs text-app-ink pt-2 border-t border-app-border">
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>Unlimited Study Libraries</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>5 GB High-Speed Vector Storage</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>500 Questions / day (p95 &lt; 2s TTFT)</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>Unlimited Mock Tests with Weak-Topic Tracking</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>1,000 OCR Pages / month</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>Clean Watermark-Free PDF &amp; DOCX Export</span>
              </li>
            </ul>
          </div>

          <Link href="/signup">
            <Button variant="primary" size="md" className="w-full">
              Upgrade to Pro (₹149/mo)
            </Button>
          </Link>
        </div>
      </div>

      {/* Trust & Guarantee */}
      <div className="p-4 rounded-xl bg-app-surface border border-app-border text-center text-xs text-app-ink-secondary space-y-1">
        <div className="flex items-center justify-center gap-1.5 font-medium text-app-ink">
          <ShieldCheck className="w-4 h-4 text-study-success" />
          <span>Student Privacy Promise</span>
        </div>
        <p className="max-w-md mx-auto">
          Both plans come with the exact same privacy guarantee: your uploaded files are never used to train AI models and can be permanently erased in 1 click.
        </p>
      </div>
    </div>
  );
};

