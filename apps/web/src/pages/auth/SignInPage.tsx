import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ShieldCheck, ArrowRight, Lock } from 'lucide-react';

export const SignInPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const [, setLocation] = useLocation();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    try {
      setIsLoading(true);
      await signIn(email, password);
      showToast('Signed in successfully', 'success');
      setLocation('/app');
    } catch {
      showToast('Failed to sign in. Check your email and password.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-app-bg text-app-ink">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-sm shadow-subtle">
              S
            </div>
            <span className="font-semibold text-app-ink tracking-tight">Self Library</span>
          </Link>
          <h1 className="text-xl font-semibold text-app-ink tracking-tight">
            Sign in to your study library
          </h1>
          <p className="text-xs text-app-ink-secondary">
            Your notes, your language, strictly grounded answers.
          </p>
        </div>

        {/* Card */}
        <div className="p-6 rounded-xl bg-app-surface border border-app-border shadow-card space-y-4">
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <Input
              label="Email address"
              type="email"
              placeholder="student@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <Link href="/forgot-password" className="text-accent hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-2"
              isLoading={isLoading}
            >
              Sign In
            </Button>
          </form>

          <div className="pt-3 border-t border-app-border text-center text-xs text-app-ink-secondary">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-accent font-semibold hover:underline">
              Create an account
            </Link>
          </div>
        </div>

        <div className="text-center text-[11px] text-app-ink-tertiary flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-study-success" />
          <span>India DPDP Act 2023 compliant student data protection</span>
        </div>
      </div>
    </div>
  );
};

