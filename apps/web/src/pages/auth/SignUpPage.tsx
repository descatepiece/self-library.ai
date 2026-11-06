import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ShieldCheck } from 'lucide-react';
import { LogoMark } from '../../components/shared/LogoMark';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';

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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="inline-flex flex-col items-center gap-2 group"
            onDoubleClick={(e) => {
              e.preventDefault();
              window.location.reload();
            }}
          >
            <LogoMark size={48} onDoubleClick={() => window.location.reload()} />
            <span className="wordmark text-xl">
              Self <b>Library</b>
            </span>
          </Link>
          <h1 className="text-xl font-semibold text-[var(--text)] tracking-tight">
            Create your study account
          </h1>
          <p className="text-xs text-[var(--text-soft)]">
            Start uploading notes and getting answers in your language.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
          {/* Primary Google Sign Up Button */}
          <GoogleSignInButton label="Sign up with Google" />

          {/* Divider */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border)]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[var(--surface)] px-2 text-[11px] text-[var(--text-soft)] font-medium">
                or register with email
              </span>
            </div>
          </div>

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
            <div className="pt-2 border-t border-[var(--border)] text-xs text-[var(--text-soft)] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--success)] shrink-0" />
              <span>Open to school, college, and lifelong students of all stages.</span>
            </div>

            <Button
              type="submit"
              variant="cta"
              size="md"
              className="w-full mt-3"
              isLoading={isLoading}
            >
              Create Account
            </Button>
          </form>

          <div className="pt-3 border-t border-[var(--border)] text-center text-xs text-[var(--text-soft)]">
            Already have an account?{' '}
            <Link href="/signin" className="text-[var(--primary)] font-semibold hover:underline">
              Sign in
            </Link>
          </div>
        </div>

        <div className="text-center text-[11px] text-[var(--text-soft)] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--success)]" />
          <span>India DPDP Act 2023 compliant student data protection</span>
        </div>
      </div>
    </div>
  );
};
