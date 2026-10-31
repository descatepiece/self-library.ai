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
    if (!email.trim() || !name.trim() || !password) return;
    if (isMinor && !hasParentalConsent) return;

    try {
      setIsLoading(true);
      await signUp(email, name, password, isMinor, hasParentalConsent);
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

            {/* Open to all learners */}
            <div className="pt-2 border-t border-app-border text-xs text-app-ink-secondary flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Open to school, college, and lifelong students of all stages.</span>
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

