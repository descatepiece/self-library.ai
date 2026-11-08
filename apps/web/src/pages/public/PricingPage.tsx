import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { FestiveBanner } from '../../components/shared/FestiveBanner';
import { PaymentCheckoutModal } from '../../components/payment/PaymentCheckoutModal';
import { FESTIVE_CONFIG } from '../../config/festive';
import { Check, ShieldCheck, Zap, Sparkles, HelpCircle, ArrowRight, Wallet, Flame } from 'lucide-react';

export const PricingPage: React.FC = () => {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [checkoutPlan, setCheckoutPlan] = useState<'compatible' | 'max' | null>(null);

  const handleSelectPlan = (planId: 'compatible' | 'max') => {
    if (user) {
      setCheckoutPlan(planId);
    } else {
      setLocation('/signup');
    }
  };

  return (
    <div className="space-y-12 max-w-5xl mx-auto px-4 sm:px-6">
      {/* Top Diwali & Festive Offer Banner */}
      <FestiveBanner onUpgradeClick={() => handleSelectPlan('compatible')} />

      <div className="text-center space-y-3">
        <Badge variant="accent">Honest &amp; India-First Pricing</Badge>
        <h1 className="text-2xl sm:text-4xl font-semibold text-app-ink tracking-tight font-fraunces">
          Simple, Transparent Plans Built for Students
        </h1>
        <p className="text-xs sm:text-sm text-app-ink-secondary max-w-xl mx-auto leading-relaxed">
          Start studying completely free. Upgrade anytime to unlock massive textbook storage, unlimited mock tests, and high-reasoning AI.
        </p>

        {/* Monthly vs Yearly Billing Switcher */}
        <div className="pt-2 flex items-center justify-center gap-3 text-xs">
          <span className={billingCycle === 'monthly' ? 'font-semibold text-app-ink' : 'text-app-ink-secondary'}>
            Monthly
          </span>
          <button
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
            className="w-12 h-6 rounded-full bg-[var(--surface-3)] p-1 border border-app-border relative transition-colors cursor-pointer"
            aria-label="Toggle Monthly / Yearly billing"
          >
            <div
              className={`w-4 h-4 rounded-full bg-[var(--primary)] transition-transform duration-200 ${
                billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
          <span className={billingCycle === 'yearly' ? 'font-semibold text-app-ink flex items-center gap-1.5' : 'text-app-ink-secondary'}>
            <span>Yearly</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-500 font-mono font-semibold">
              Save 40%
            </span>
          </span>
        </div>
      </div>

      {/* 3 Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {/* Tier 1: Free Starter */}
        <div className="p-6 sm:p-7 rounded-2xl bg-app-surface border border-app-border shadow-subtle flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-app-ink font-fraunces">Free Student</h3>
              <Badge variant="neutral">Starter</Badge>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono text-app-ink">₹0</span>
              <span className="text-xs text-app-ink-secondary font-mono">/ forever</span>
            </div>

            <p className="text-xs text-app-ink-secondary leading-relaxed min-h-[32px]">
              Perfect for revision from professor slides, lecture handouts, and syllabus outlines.
            </p>

            <ul className="space-y-2.5 text-xs text-app-ink pt-3 border-t border-app-border">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span><strong>3</strong> Study Libraries</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span><strong>100 MB</strong> Private Storage</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span><strong>30</strong> Grounded Questions / day</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span><strong>5</strong> Auto-Scored Tests / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span><strong>50</strong> OCR Pages / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-study-success shrink-0" />
                <span>Gemini 1.5 Flash Free Tier</span>
              </li>
            </ul>
          </div>

          <Link href="/signup">
            <Button variant="secondary" size="md" className="w-full">
              Get Started Free
            </Button>
          </Link>
        </div>

        {/* Tier 2: Compatible Plus (Highlighted) */}
        <div className="p-6 sm:p-7 rounded-2xl bg-app-surface border-2 border-[var(--primary)] shadow-card flex flex-col justify-between space-y-6 relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[var(--primary)] text-[var(--primary-fg)] text-[10px] font-semibold tracking-wide uppercase font-mono shadow-sm flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Most Popular
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-app-ink font-fraunces">Compatible Plus</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/15 text-blue-500 font-semibold border border-blue-500/20">
                {FESTIVE_CONFIG.enabled ? '🪔 50% Diwali Off' : 'Semester Pass'}
              </span>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs text-app-ink-secondary">
                <span className="line-through font-mono">₹{billingCycle === 'monthly' ? '299' : '1,999'}</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-500/20 text-amber-300 font-semibold font-mono">
                  50% OFF
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold font-mono text-app-ink">
                  ₹{billingCycle === 'monthly' ? '149' : '999'}
                </span>
                <span className="text-xs text-app-ink-secondary font-mono">
                  {billingCycle === 'yearly' ? '/ year (₹83/mo)' : '/ month'}
                </span>
              </div>
            </div>

            <p className="text-xs text-app-ink-secondary leading-relaxed min-h-[32px]">
              Balanced for college students storing full-semester notes, textbooks, and past papers.
            </p>

            <ul className="space-y-2.5 text-xs text-app-ink pt-3 border-t border-app-border">
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span><strong>15</strong> Study Libraries</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span><strong>2 GB</strong> Storage (~50 Textbooks)</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span><strong>150</strong> Grounded Questions / day</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span><strong>30</strong> Mock Tests / month</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span><strong>300</strong> OCR Pages for Handwritten Notes</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                <span>Priority Ingestion + Multi-Language</span>
              </li>
            </ul>
          </div>

          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => handleSelectPlan('compatible')}
          >
            Get Compatible (₹{billingCycle === 'monthly' ? '149/mo' : '999/yr'})
          </Button>
        </div>

        {/* Tier 3: Max Scholar */}
        <div className="p-6 sm:p-7 rounded-2xl bg-app-surface border border-purple-500/30 shadow-subtle flex flex-col justify-between space-y-6 relative">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-app-ink font-fraunces">Max Scholar</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-400 font-semibold border border-purple-500/25">
                {FESTIVE_CONFIG.enabled ? '🪔 50% Diwali Off' : 'UPSC / GATE Pass'}
              </span>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs text-app-ink-secondary">
                <span className="line-through font-mono">₹{billingCycle === 'monthly' ? '699' : '4,999'}</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-500/20 text-amber-300 font-semibold font-mono">
                  50% OFF
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold font-mono text-app-ink">
                  ₹{billingCycle === 'monthly' ? '349' : '2,499'}
                </span>
                <span className="text-xs text-app-ink-secondary font-mono">
                  {billingCycle === 'yearly' ? '/ year (₹208/mo)' : '/ month'}
                </span>
              </div>
            </div>

            <p className="text-xs text-app-ink-secondary leading-relaxed min-h-[32px]">
              For intensive multi-year exam preparation: UPSC, GATE, JEE, NEET, CA, and Medical.
            </p>

            <ul className="space-y-2.5 text-xs text-app-ink pt-3 border-t border-app-border">
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span><strong>50</strong> Study Libraries (Full Syllabus)</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span><strong>10 GB</strong> High-Speed Vector Storage</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span><strong>500</strong> Grounded Questions / day</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span><strong>100</strong> Mock Tests &amp; Rubric Scoring</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span><strong>1,000</strong> OCR Pages / month</span>
              </li>
              <li className="flex items-center gap-2 font-medium">
                <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>High-Reasoning AI + Clean PDF Export</span>
              </li>
            </ul>
          </div>

          <Button
            variant="secondary"
            size="md"
            className="w-full hover:border-purple-400"
            onClick={() => handleSelectPlan('max')}
          >
            Upgrade to Max (₹{billingCycle === 'monthly' ? '349/mo' : '2,499/yr'})
          </Button>
        </div>
      </div>

      {/* Direct Settlement to Your Account Explainer */}
      <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] font-fraunces">
            <Wallet className="w-4 h-4 text-emerald-500" />
            <span>Direct Merchant Settlement to Your Bank Account</span>
          </div>
          <p className="text-xs text-[var(--text-soft)] leading-relaxed">
            All student subscription payments via UPI (Google Pay, PhonePe, Paytm), NetBanking, and RuPay/Visa cards
            settle directly into your connected Razorpay/Stripe bank account within 24-48 hours.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1.5 font-mono">
          <div className="text-[var(--text-soft)] text-[11px]">Gross Margin on 100 Compatible Subscribers:</div>
          <div className="text-emerald-500 font-bold text-base">₹14,900 / month Revenue</div>
          <div className="text-[var(--text-soft)] text-[10px]">
            Server &amp; Storage Cost: ~₹1,000 | <strong>Net Profit: ~₹13,900 / mo</strong> to upgrade models &amp; storage!
          </div>
        </div>
      </div>

      {/* Trust & Guarantee */}
      <div className="p-4 rounded-xl bg-app-surface border border-app-border text-center text-xs text-app-ink-secondary space-y-1">
        <div className="flex items-center justify-center gap-1.5 font-medium text-app-ink">
          <ShieldCheck className="w-4 h-4 text-study-success" />
          <span>Student Privacy Promise</span>
        </div>
        <p className="max-w-md mx-auto">
          All tiers are protected by strict tenant isolation. Your uploaded documents are never used to train public AI models.
        </p>
      </div>

      {/* Realistic Indian Checkout Modal */}
      <PaymentCheckoutModal
        isOpen={checkoutPlan !== null}
        planId={checkoutPlan || 'compatible'}
        initialBillingCycle={billingCycle}
        onClose={() => setCheckoutPlan(null)}
        onSuccess={() => {
          setCheckoutPlan(null);
          setLocation('/app/settings');
        }}
      />
    </div>
  );
};
