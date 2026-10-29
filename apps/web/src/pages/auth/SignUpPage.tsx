import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ShieldCheck } from 'lucide-react';

export const SignUpPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [hasParentalConsent, setHasParentalConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { signUp } = useAuth();
  const { showToast } = useToast();
  const [, setLocation] = useLocation();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;

    if (isMinor && !hasParentalConsent) {
      showToast('Parental consent is required for students under 18 under DPDP Act 2023.', 'error');
      return;
    }

    try {
      setIsLoading(true);
      await signUp(email, name, isMinor);
      showToast('Account created! Welcome to Self Library.', 'success');
      setLocation('/app');
    } catch {
      showToast('Registration failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-app-bg text-app-ink">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-sm shadow-subtle">
              S
            </div>
            <span className="font-semibold text-app-ink tracking-tight">Self Library</span>
          </Link>
          <h1 className="text-xl font-semibold text-app-ink tracking-tight">
            Create your study account
          </h1>
          <p className="text-xs text-app-ink-secondary">
            Start uploading notes and getting answers in your language.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-app-surface border border-app-border shadow-card space-y-4">
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <Input
              label="Full name"
              type="text"
              placeholder="e.g. Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Email address"
              type="email"
              placeholder="student@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Choose a password"
              type="password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {/* DPDP Act 2023 Age & Parental Consent Flow */}
            <div className="pt-2 border-t border-app-border space-y-2 text-xs">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="mt-0.5 rounded border-app-border text-accent focus:ring-accent"
                />
                <span className="text-app-ink-secondary leading-normal">
                  I am under 18 years of age (School / Minor student).
                </span>
              </label>

              {isMinor && (
                <label className="flex items-start gap-2 cursor-pointer p-2.5 rounded bg-study-warning-bg/40 border border-study-warning-border">
                  <input
                    type="checkbox"
                    checked={hasParentalConsent}
                    onChange={(e) => setHasParentalConsent(e.target.checked)}
                    className="mt-0.5 rounded border-app-border text-accent focus:ring-accent"
                  />
                  <span className="text-[11px] text-app-ink leading-normal">
                    My parent or legal guardian consents to this educational account as required by the <strong>India DPDP Act 2023</strong>.
                  </span>
                </label>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-3"
              isLoading={isLoading}
            >
              Create Account
            </Button>
          </form>

          <div className="pt-3 border-t border-app-border text-center text-xs text-app-ink-secondary">
            Already have an account?{' '}
            <Link href="/signin" className="text-accent font-semibold hover:underline">
              Sign in
            </Link>
          </div>
        </div>

        <div className="text-center text-[11px] text-app-ink-tertiary">
          By signing up, you agree to our Terms of Service &amp; Privacy Policy.
        </div>
      </div>
    </div>
  );
};

