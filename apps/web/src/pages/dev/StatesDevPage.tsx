import React, { useState } from 'react';
import { useAppTheme } from '../../context/ThemeContext';
import { useI18n, SupportedLanguage } from '../../lib/i18n';
import {
  StateCard,
  InlineState,
  Banner,
  SkeletonFileRow,
  SkeletonCard,
  SkeletonChatMessage,
  FieldError,
  FieldHint,
  FormSummary,
  SessionExpiredModal,
  NotInNotesCard,
} from '../../components/states';
import { Button } from '../../components/ui/Button';
import {
  FolderPlus,
  UploadCloud,
  FileCheck2,
  AlertTriangle,
  WifiOff,
  Wifi,
  Clock,
  Sparkles,
  BookOpen,
  Lock,
  Sun,
  Moon,
  Smartphone,
  Monitor,
  CheckCircle2,
  FileX2,
  ShieldCheck,
  Send,
} from 'lucide-react';

export const StatesDevPage: React.FC = () => {
  const { isDark, toggleTheme } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  // Interactive dev preview controls
  const [isMobilePreview, setIsMobilePreview] = useState(false);
  const [simulatedNetwork, setSimulatedNetwork] = useState<'online' | 'slow' | 'offline'>('online');
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'all' | 'empty' | 'loading' | 'error' | 'network' | 'no_result' | 'forms' | 'success'
  >('all');

  // Form validation simulation state
  const [formValues, setFormValues] = useState({ libraryName: '', email: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({
    libraryName: 'Naam 1 se 120 letters ka hona chahiye.',
    email: 'Email sahi nahi lag raha, jaise name@example.com.',
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors duration-150 p-4 sm:p-8 font-sans">
      {/* Dev Header & Switcher Toolbar */}
      <div className="max-w-6xl mx-auto mb-8 p-4 sm:p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--primary)] text-[var(--primary-fg)] font-bold">
                Design System
              </span>
              <span className="text-xs font-mono text-[var(--text-soft)]">WCAG 2.2 AA / AAA Verified</span>
            </div>
            <h1 className="text-2xl font-bold text-[var(--text)] tracking-tight mt-1">
              Self Library UI States Suite
            </h1>
            <p className="text-xs text-[var(--text-soft)] mt-0.5">
              Testing all 10 states across light/dark themes, responsive viewports, and Indic languages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="sm"
              icon={isDark ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-emerald-600" />}
              onClick={toggleTheme}
            >
              {isDark ? 'Dark (Burgundy Noir)' : 'Light (Nomiki Creme)'}
            </Button>

            {/* Viewport Width Preview Toggle */}
            <Button
              variant="outline"
              size="sm"
              icon={isMobilePreview ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
              onClick={() => setIsMobilePreview(!isMobilePreview)}
            >
              {isMobilePreview ? 'Desktop (100%)' : 'Mobile (360px)'}
            </Button>

            {/* Test Session Expiry Modal */}
            <Button
              variant="cta"
              size="sm"
              icon={<Lock className="w-3.5 h-3.5" />}
              onClick={() => setIsSessionModalOpen(true)}
            >
              Trigger Session Expiry
            </Button>
          </div>
        </div>

        {/* Filters & Language Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          {/* Language Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[var(--text-soft)] font-medium">Language:</span>
            {(['hinglish', 'en', 'hi', 'mr', 'kn'] as SupportedLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                  language === lang
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-1 font-semibold'
                    : 'bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)]'
                }`}
              >
                {lang === 'hinglish' ? 'Hinglish (Default)' : lang === 'hi' ? 'हिंदी (Hindi)' : lang === 'mr' ? 'मराठी (Marathi)' : lang === 'kn' ? 'ಕನ್ನಡ (Kannada)' : 'English'}
              </button>
            ))}
          </div>

          {/* Network Simulator */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[var(--text-soft)] font-medium">Network Sim:</span>
            {(['online', 'slow', 'offline'] as const).map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setSimulatedNetwork(net)}
                className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                  simulatedNetwork === net
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-semibold shadow-1'
                    : 'bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)]'
                }`}
              >
                {net}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Network Banners Simulation Bar */}
      <div className="max-w-6xl mx-auto mb-6 space-y-2">
        {simulatedNetwork === 'offline' && (
          <Banner
            icon={<WifiOff className="w-4 h-4" />}
            message={t('offline.banner', 'Internet nahi hai. Tumhara kaam aur drafts safe hain.')}
            variant="warning"
            role="alert"
          />
        )}

        {simulatedNetwork === 'slow' && (
          <Banner
            icon={<Clock className="w-4 h-4" />}
            message={t('slow_network.banner', 'Slow network detected. Heavy files me thoda extra time lag sakta hai.')}
            variant="info"
            action={{ label: 'Cancel', onClick: () => setSimulatedNetwork('online') }}
            onDismiss={() => setSimulatedNetwork('online')}
            role="status"
          />
        )}
      </div>

      {/* Main Preview Container (Desktop or 360px Mobile Frame) */}
      <div
        className={`mx-auto transition-all duration-200 ${
          isMobilePreview
            ? 'max-w-[360px] border-2 border-[var(--border-strong)] rounded-3xl p-4 shadow-2 bg-[var(--bg)] min-h-[740px]'
            : 'max-w-6xl'
        }`}
      >
        <div className="space-y-12">
          {/* =========================================================================
              1. EMPTY STATES
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              1. Empty States (No Libraries, No Files, No Chats, No Tests)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* No Libraries */}
              <StateCard
                icon={<FolderPlus className="w-8 h-8" />}
                title={t('empty.libraries_title', 'Abhi koi library nahi hai')}
                description={t('empty.libraries_desc', 'Apni pehli library banao aur study notes upload karo.')}
                variant="neutral"
                primaryAction={{
                  label: t('empty.libraries_action', 'Library Banao'),
                  onClick: () => alert('Create library action triggered'),
                }}
              />

              {/* Library with No Files */}
              <StateCard
                icon={<UploadCloud className="w-8 h-8" />}
                title={t('empty.files_title', 'Notes daalo, baaki hum sambhal lenge')}
                description={t('empty.files_desc', 'PDF, PPT, DOCX ya image upload karo. 20 MB tak allowed hai.')}
                variant="neutral"
                primaryAction={{
                  label: t('empty.files_action', 'Notes Upload Karo'),
                  onClick: () => alert('Upload notes triggered'),
                }}
                secondaryAction={{
                  label: 'Guidelines dekho',
                  onClick: () => {},
                }}
              />

              {/* No Mock Tests */}
              <StateCard
                icon={<FileCheck2 className="w-8 h-8" />}
                title={t('empty.tests_title', 'Abhi koi test nahi bana')}
                description={t('empty.tests_desc', 'Apne notes se customized mock tests generate karo aur exam readiness check karo.')}
                variant="neutral"
                primaryAction={{
                  label: t('empty.tests_action', 'Mock Test Banao'),
                  onClick: () => {},
                }}
              />

              {/* Empty Chat Prompt Starters */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--success)]" />
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {t('empty.chats_guarantee', 'Sirf tumhare notes se jawab milega (Strict Grounding)')}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-soft)]">
                    Niche diye gaye example sawalo se start karein ya apna sawal type karein:
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    t('empty.chats_prompt_1', 'Is chapter ke key formulas kya hain?'),
                    t('empty.chats_prompt_2', 'Main concept ko 3 bullet points me samjhao'),
                    t('empty.chats_prompt_3', 'Exam ke liye most repeated definition kya hai?'),
                  ].map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => alert(`Prompt selected: ${prompt}`)}
                      className="w-full text-left p-3 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs text-[var(--text)] transition-colors cursor-pointer"
                    >
                      &ldquo;{prompt}&rdquo;
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-soft)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>Strict zero-hallucination model verification</span>
                </div>
              </div>
            </div>
          </section>

          {/* =========================================================================
              2. LOADING STATES & SKELETONS
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              2. Loading States &amp; Shimmer Skeletons
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* File row skeletons */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[var(--text-soft)] block">Document List Loading:</span>
                <SkeletonFileRow />
                <SkeletonFileRow />
              </div>

              {/* Card skeleton */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[var(--text-soft)] block">Card Loading:</span>
                <SkeletonCard />
              </div>

              {/* Chat message skeleton */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-[var(--text-soft)] block">Chat Stream Retrieval:</span>
                <SkeletonChatMessage role="assistant" />
              </div>
            </div>

            {/* Per-file upload progress simulation */}
            <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-3 shadow-1 max-w-xl">
              <span className="text-xs font-semibold text-[var(--text)] block">
                Per-File Ingestion Pipeline Progress:
              </span>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text)]">Thermodynamics_Notes.pdf</span>
                  <span className="font-mono text-[var(--text-soft)]">68% &bull; Scanning (ClamAV)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--surface-3)] overflow-hidden">
                  <div className="h-full bg-[var(--primary)] transition-all duration-300 w-[68%]" />
                </div>
              </div>
            </div>
          </section>

          {/* =========================================================================
              3. ERROR STATES (500, Chat Failure, Upload Rejected, 404)
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              3. Error States (Calm, Non-Technical, Humanized)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Generic 500 with Support Code */}
              <StateCard
                icon={<AlertTriangle className="w-8 h-8" />}
                title={t('error.generic_title', 'Kuch gadbad ho gayi')}
                description={t('error.generic_desc', 'Ye hamari taraf se issue hai, tumhari galti nahi hai. Tumhara kaam safe hai.')}
                variant="danger"
                supportCode="ERR-9X72"
                role="alert"
                primaryAction={{
                  label: t('error.retry', 'Phir se try karo'),
                  onClick: () => alert('Retry clicked'),
                }}
                secondaryAction={{
                  label: t('error.go_dashboard', 'Dashboard par jao'),
                  onClick: () => {},
                }}
              />

              {/* Chat Inline Failure with user draft preserved */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-soft)] uppercase tracking-wider mb-2">
                    Inline Chat Retrieval Failure
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--primary-soft)] text-xs text-[var(--text)] mb-3">
                    &ldquo;Explain Carnot Engine efficiency in terms of source and sink temperature.&rdquo;
                  </div>
                  <InlineState
                    icon={<AlertTriangle className="w-4 h-4" />}
                    title={t('error.chat_failed', 'Jawab nahi aa paya. Notes safe hain.')}
                    description="Network glitch ke kaaran generation ruk gayi."
                    variant="danger"
                    role="alert"
                    action={{
                      label: t('error.chat_retry', 'Retry answer'),
                      onClick: () => alert('Retrying answer stream'),
                    }}
                  />
                </div>

                <div className="text-[11px] text-[var(--text-soft)] pt-2 border-t border-[var(--border)]">
                  Student question is safely preserved in composer without data loss.
                </div>
              </div>

              {/* 404 / Forbidden Resource Masked */}
              <StateCard
                icon={<FileX2 className="w-8 h-8" />}
                title={t('error.not_found_title', 'Ye page nahi mila')}
                description={t('error.not_found_desc', 'Jo link tum dhundh rahe ho wo exist nahi karti ya access remove ho gaya hai.')}
                variant="neutral"
                primaryAction={{
                  label: t('error.go_dashboard', 'Dashboard par jao'),
                  onClick: () => {},
                }}
              />

              {/* 429 Rate Limited with Countdown */}
              <StateCard
                icon={<Clock className="w-8 h-8" />}
                title={t('error.rate_limited_title', 'Thoda ruko, bahut jaldi ho gaya')}
                description={t('error.rate_limited_desc', 'Thodi der baad dobara sawal bhejo.')}
                variant="warning"
                details={<span>Cool-down period: 28 seconds remaining.</span>}
                primaryAction={{
                  label: 'Wait (28s)',
                  onClick: () => {},
                }}
              />
            </div>
          </section>

          {/* =========================================================================
              4. NOT IN YOUR NOTES (Core Product State, Never Red)
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              4. Core Product State: &ldquo;Ye tumhare notes me nahi mila&rdquo;
            </h2>

            <div className="max-w-2xl">
              <NotInNotesCard
                searchedFiles={['Engineering_Physics_Unit2.pdf', 'Lab_Manual_Sem1.docx']}
                onSwitchScope={() => alert('Switch scope dialog opened')}
                onExtendedMode={() => alert('Extended mode activated')}
                onRephrase={() => alert('Focusing question input for rephrasing')}
              />
            </div>
          </section>

          {/* =========================================================================
              5. PERMISSION & QUOTA LIMITS
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              5. Permission &amp; Daily Quota Limits
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Daily Quota Exceeded */}
              <StateCard
                icon={<Sparkles className="w-8 h-8" />}
                title={t('permission.quota_title', 'Aaj ki free limit poori ho gayi')}
                description={t('permission.quota_desc', 'Aapke plan ke daily queries use ho chuke hain. Kal subah limit reset ho jayegi.')}
                variant="info"
                primaryAction={{
                  label: t('permission.upgrade_pro', 'Pro Plan Dekho'),
                  onClick: () => alert('Viewing Pro Plan'),
                }}
                secondaryAction={{
                  label: t('permission.tomorrow', 'Kal wapas aana'),
                  onClick: () => {},
                }}
              />

              {/* Permission Denied 403 */}
              <StateCard
                icon={<Lock className="w-8 h-8" />}
                title={t('permission.denied_title', 'Is area ki permission nahi hai')}
                description={t('permission.denied_desc', 'Tumhare account ke paas is resource ko access karne ki permission nahi hai.')}
                variant="warning"
                primaryAction={{
                  label: t('error.go_dashboard', 'Dashboard par jao'),
                  onClick: () => {},
                }}
              />
            </div>
          </section>

          {/* =========================================================================
              6. FORM VALIDATION STATES
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              6. Form Validation &amp; Error Summary
            </h2>

            <div className="max-w-md p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <FormSummary
                errors={formErrors}
                onFocusField={(field) => {
                  const el = document.getElementById(`field-${field}`);
                  el?.focus();
                }}
              />

              <div className="space-y-1.5">
                <label htmlFor="field-libraryName" className="block text-xs font-semibold text-[var(--text)]">
                  Library Name
                </label>
                <input
                  id="field-libraryName"
                  type="text"
                  value={formValues.libraryName}
                  onChange={(e) => {
                    setFormValues({ ...formValues, libraryName: e.target.value });
                    if (e.target.value.trim()) {
                      setFormErrors((prev) => ({ ...prev, libraryName: '' }));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface)] border-2 border-[var(--danger)] text-[var(--text)] focus:outline-none"
                  aria-invalid="true"
                  aria-describedby="error-libraryName"
                />
                <FieldError id="error-libraryName" error={formErrors.libraryName} />
                <FieldHint hint="Give your library a descriptive name like 'Physics Semester 1'" />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="field-email" className="block text-xs font-semibold text-[var(--text)]">
                  Student Email
                </label>
                <input
                  id="field-email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => {
                    setFormValues({ ...formValues, email: e.target.value });
                    if (e.target.value.includes('@')) {
                      setFormErrors((prev) => ({ ...prev, email: '' }));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface)] border-2 border-[var(--danger)] text-[var(--text)] focus:outline-none"
                  aria-invalid="true"
                  aria-describedby="error-email"
                />
                <FieldError id="error-email" error={formErrors.email} />
              </div>
            </div>
          </section>

          {/* =========================================================================
              7. SUCCESS STATES
              ========================================================================= */}
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--primary)]">
              7. Success States (Calm Celebration, Toast with Undo)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Practice test completed celebration */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center mx-auto shadow-1">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[var(--text)]">
                    {t('success.test_submitted', 'Test submit ho gaya!')}
                  </h3>
                  <div className="font-mono text-3xl font-bold text-[var(--primary)] mt-1">
                    9 / 10 <span className="text-sm font-normal text-[var(--text-soft)]">(90%)</span>
                  </div>
                  <p className="text-xs text-[var(--text-soft)] mt-1">
                    Outstanding recall. 0 weak concepts identified in this review session.
                  </p>
                </div>

                <div className="pt-2 flex justify-center gap-2">
                  <Button variant="cta" size="sm">
                    Review Question Explanations
                  </Button>
                  <Button variant="outline" size="sm">
                    Dashboard
                  </Button>
                </div>
              </div>

              {/* Toast Undo Simulation */}
              <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-[var(--text)] block mb-1">
                    Accessible Toast with Undo Action:
                  </span>
                  <div
                    role="status"
                    className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between text-xs text-[var(--text)] shadow-2"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                      <span>Document &ldquo;Lecture3.pdf&rdquo; deleted.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => alert('Undo clicked')}
                      className="px-2 py-1 rounded bg-[var(--surface)] border border-[var(--border)] font-semibold text-[var(--primary)] text-xs hover:bg-[var(--surface-3)] cursor-pointer"
                    >
                      Undo (8s)
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--text-soft)] pt-2 border-t border-[var(--border)]">
                  Toasts pause auto-dismiss on mouse hover and keyboard focus (WCAG 2.2 AA).
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Session Expired Modal Triggerable */}
      <SessionExpiredModal
        isOpen={isSessionModalOpen}
        onClose={() => setIsSessionModalOpen(false)}
      />
    </div>
  );
};

