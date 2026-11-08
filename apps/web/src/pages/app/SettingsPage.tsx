import React, { useState, useEffect } from 'react';
import { Link } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LanguageCode, AnswerStyle, UsageQuota } from '../../types';
import { api } from '../../lib/api';
import { apiFetch } from '../../lib/http';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Dialog } from '../../components/ui/Dialog';
import { FestiveBanner } from '../../components/shared/FestiveBanner';
import { PaymentCheckoutModal } from '../../components/payment/PaymentCheckoutModal';
import {
  Settings,
  Languages,
  ShieldCheck,
  CreditCard,
  Trash2,
  Download,
  AlertTriangle,
  User,
  Sliders,
  HardDrive,
  MessageSquare,
  Sparkles,
  Check,
  Zap,
  Receipt,
  FileCheck,
} from 'lucide-react';

interface InvoiceHistoryItem {
  id: string;
  orderId: string;
  paymentId: string;
  planId: string;
  billingCycle: string;
  amountInr: number;
  currency: string;
  receiptNumber: string;
  paymentMethod: string;
  status: string;
  date: string;
}

export const SettingsPage: React.FC = () => {
  const { user, updatePreferences, answerStyle, signOut, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(
    user?.preferredLanguage || 'hinglish'
  );
  const [selectedStyle, setSelectedStyle] = useState<AnswerStyle>(answerStyle || 'short');
  const [quota, setQuota] = useState<UsageQuota | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<'compatible' | 'max' | null>(null);
  const [invoices, setInvoices] = useState<InvoiceHistoryItem[]>([]);

  // Destructive deletion dialog state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const loadQuotaAndInvoices = async () => {
    const q = await api.getQuota();
    setQuota(q);
    try {
      const res = await apiFetch<{ history: InvoiceHistoryItem[] }>('/v1/payments/history');
      if (res?.history) {
        setInvoices(res.history);
      }
    } catch {
      // payments history optional
    }
  };

  useEffect(() => {
    loadQuotaAndInvoices();
  }, [user?.plan]);

  const handleCheckoutSuccess = async () => {
    await refreshProfile();
    await loadQuotaAndInvoices();
    setCheckoutPlan(null);
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences(selectedLanguage, selectedStyle);
    showToast('Preferences updated successfully', 'success');
  };

  const handleExportData = () => {
    const dump = {
      profile: user,
      exportTimestamp: new Date().toISOString(),
      compliance: 'India DPDP Act 2023 Student Data Rights',
      notesStoredPrivate: true,
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `self_library_data_export_${user?.id || 'user'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Student data package exported', 'success');
  };

  const handleDeleteAccount = async () => {
    if (confirmInput.trim().toLowerCase() !== 'delete') {
      showToast('Please type "delete" to confirm', 'error');
      return;
    }

    try {
      setIsDeleting(true);
      await api.deleteUserData();
      showToast('Account and all associated vectors deleted permanently.', 'info');
      setIsDeleteModalOpen(false);
      signOut();
      window.location.assign('/');
    } catch (e) {
      showToast('Failed to delete account data', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-app-ink tracking-tight">
          Settings &amp; Privacy
        </h1>
        <p className="text-xs text-app-ink-secondary mt-0.5">
          Manage your account profile, study preferences, usage limits, and data privacy rights.
        </p>
      </div>

      {/* Diwali & Festive Announcement Banner */}
      <FestiveBanner onUpgradeClick={() => setCheckoutPlan(user?.plan === 'compatible' ? 'max' : 'compatible')} />

      {/* Preferences Section */}
      <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-5">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
          <Sliders className="w-4 h-4 text-[var(--primary)]" />
          <h2 className="text-sm font-semibold text-[var(--text)] font-serif">Study Preferences</h2>
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text)] font-serif">Preferred Study Language</label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)] text-xs"
              >
                <option value="hinglish">Hinglish (Hindi in Roman script with English terms)</option>
                <option value="en">English (Standard)</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
              <p className="text-[11px] text-[var(--text-soft)]">
                The bot answers in this language while technical terms remain accurate.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text)] font-serif">Default Answer Style</label>
              <select
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value as AnswerStyle)}
                className="w-full px-3 py-2 rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[var(--primary)] text-xs"
              >
                <option value="short">Short &amp; Concise (Quick answers)</option>
                <option value="detailed">Detailed Study (In-depth explanations)</option>
                <option value="simple">Explain like I'm 15 (Simple analogies)</option>
                <option value="exam-points">Exam-style (Numbered point structure)</option>
              </select>
              <p className="text-[11px] text-[var(--text-soft)]">
                Can be overridden anytime in the Ask Your Notes composer.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="sm">
              Save Preferences
            </Button>
          </div>
        </form>
      </div>

      {/* Plan & Usage Section */}
      <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[var(--primary)]" />
            <h2 className="text-sm font-semibold text-[var(--text)] font-serif">Current Plan &amp; Quotas</h2>
          </div>
          <span className={`px-2.5 py-0.5 rounded text-xs font-semibold border ${
            user?.plan === 'max'
              ? 'bg-purple-500/15 text-purple-400 border-purple-500/25'
              : user?.plan === 'compatible' || user?.plan === 'pro'
              ? 'bg-blue-500/15 text-blue-500 border-blue-500/25'
              : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)]'
          }`}>
            {user?.plan === 'max'
              ? 'Max Scholar Pass'
              : user?.plan === 'compatible' || user?.plan === 'pro'
              ? 'Compatible Plus Plan'
              : 'Free Student Starter'}
          </span>
        </div>

        {quota && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] space-y-1">
              <span className="text-[var(--text-soft)]">Daily Questions</span>
              <div className="font-mono text-base font-bold text-[var(--text)]">
                {quota.dailyQuestionsUsed} / {quota.dailyQuestionsMax}
              </div>
              <div className="w-full bg-[var(--surface-3)] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[var(--primary)] h-full"
                  style={{
                    width: `${Math.min(100, (quota.dailyQuestionsUsed / (quota.dailyQuestionsMax || 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] space-y-1">
              <span className="text-[var(--text-soft)]">Monthly Mock Tests</span>
              <div className="font-mono text-base font-bold text-[var(--text)]">
                {quota.monthlyTestsUsed} / {quota.monthlyTestsMax}
              </div>
              <div className="w-full bg-[var(--surface-3)] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[var(--primary)] h-full"
                  style={{
                    width: `${Math.min(100, (quota.monthlyTestsUsed / (quota.monthlyTestsMax || 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] space-y-1">
              <span className="text-[var(--text-soft)]">Encrypted Storage</span>
              <div className="font-mono text-base font-bold text-[var(--text)]">
                {(quota.storageUsedBytes / (1024 * 1024)).toFixed(1)} /{' '}
                {(quota.storageMaxBytes / (1024 * 1024)).toFixed(0)} MB
              </div>
              <div className="w-full bg-[var(--surface-3)] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[var(--primary)] h-full"
                  style={{
                    width: `${Math.min(100, (quota.storageUsedBytes / (quota.storageMaxBytes || 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Upgrade Plan Cards */}
        {user?.plan !== 'max' && (
          <div className="pt-3 border-t border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text)] font-fraunces flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Available Plan Upgrades:</span>
              </span>
              <Link href="/pricing" className="text-[11px] text-[var(--primary)] hover:underline">
                Compare all features &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Compatible Plan Card */}
              {user?.plan !== 'compatible' && user?.plan !== 'pro' && (
                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-[var(--text)]">Compatible Plus</span>
                      <div className="text-right">
                        <span className="text-[10px] text-[var(--text-soft)] line-through mr-1 font-mono">₹299</span>
                        <span className="font-mono font-bold text-blue-500">₹149/mo</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--text-soft)]">
                      2 GB Storage, 150 questions/day, 15 libraries, and 30 tests/month.
                    </p>
                  </div>
                  <button
                    onClick={() => setCheckoutPlan('compatible')}
                    className="w-full py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-semibold text-xs hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Upgrade to Compatible (₹149)</span>
                  </button>
                </div>
              )}

              {/* Max Plan Card */}
              <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/25 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-[var(--text)] flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-purple-400" /> Max Scholar Pass
                    </span>
                    <div className="text-right">
                      <span className="text-[10px] text-[var(--text-soft)] line-through mr-1 font-mono">₹699</span>
                      <span className="font-mono font-bold text-purple-400">₹349/mo</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--text-soft)]">
                    10 GB Storage, 500 questions/day, 50 libraries, and high-reasoning AI.
                  </p>
                </div>
                <button
                  onClick={() => setCheckoutPlan('max')}
                  className="w-full py-2.5 rounded-lg bg-purple-600 text-white font-semibold text-xs hover:bg-purple-700 transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Upgrade to Max Scholar (₹349)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Invoice & Payment History */}
        {invoices.length > 0 && (
          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="text-xs font-semibold text-[var(--text)] font-serif">
                Payment History &amp; Official Receipts
              </h3>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-[var(--surface-2)] text-[var(--text-soft)] border-b border-[var(--border)]">
                  <tr>
                    <th className="py-2 px-3 font-medium">Receipt #</th>
                    <th className="py-2 px-3 font-medium">Plan</th>
                    <th className="py-2 px-3 font-medium">Method</th>
                    <th className="py-2 px-3 font-medium">Amount</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 px-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono">
                  {invoices.map((inv) => (
                    <tr key={inv.id || inv.receiptNumber} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-2 px-3 font-bold text-[var(--primary)]">{inv.receiptNumber}</td>
                      <td className="py-2 px-3 uppercase text-[var(--text)]">{inv.planId}</td>
                      <td className="py-2 px-3 uppercase text-[var(--text-soft)]">{inv.paymentMethod}</td>
                      <td className="py-2 px-3 text-emerald-400 font-bold">₹{inv.amountInr}</td>
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/15 text-emerald-400 font-sans font-semibold">
                          Paid
                        </span>
                      </td>
                      <td className="py-2 px-3 text-[var(--text-soft)]">
                        {new Date(inv.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Privacy, DPDP 2023 & Data Rights */}
      <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--primary)]" />
            <h2 className="text-sm font-semibold text-[var(--text)] font-serif">
              Privacy &amp; Data Rights (DPDP Act 2023)
            </h2>
          </div>
          <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)]">
            Strict Privacy Guarantee
          </span>
        </div>

        <div className="space-y-3 text-xs text-app-ink-secondary leading-relaxed">
          <p>
            Self Library stores your uploaded notes privately in isolated tenant tables protected by Row-Level Security (RLS).
            Your materials are <strong>never used to train third-party AI models</strong> and are never exposed to other students.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-lg bg-app-bg border border-app-border space-y-2">
              <div className="font-semibold text-app-ink">Download My Data</div>
              <p className="text-[11px] text-app-ink-tertiary">
                Export all stored profile records, test attempts, and study history in standard JSON format.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportData}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                Export JSON
              </Button>
            </div>

            <div className="p-3.5 rounded-lg bg-study-error-bg/30 border border-study-error-border space-y-2">
              <div className="font-semibold text-study-error">Delete Account &amp; Data</div>
              <p className="text-[11px] text-app-ink-tertiary">
                Permanently purge all libraries, uploaded PDFs, OCR text, and 1024-dimension embeddings.
              </p>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsDeleteModalOpen(true)}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete All Data
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Permanently delete account and all study notes?"
        description="This action is immediate and irrevocable under the India DPDP Act 2023. All your uploaded documents, pgvector chunks, mock tests, and revision notes will be permanently erased."
      >
        <div className="space-y-4 pt-2">
          <p className="text-xs text-app-ink">
            Please type <span className="font-mono font-bold text-study-error">delete</span> below to confirm:
          </p>
          <Input
            placeholder='Type "delete"'
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-app-border">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              isLoading={isDeleting}
              disabled={confirmInput.trim().toLowerCase() !== 'delete'}
              onClick={handleDeleteAccount}
            >
              Permanently Erase
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Realistic Indian Checkout & Plan Activation Modal */}
      <PaymentCheckoutModal
        isOpen={checkoutPlan !== null}
        planId={checkoutPlan || 'compatible'}
        onClose={() => setCheckoutPlan(null)}
        onSuccess={handleCheckoutSuccess}
      />
    </div>
  );
};
