import React, { useState } from 'react';
import { Link } from 'wouter';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { LogoMark } from '../../components/shared/LogoMark';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setSubmitted(true);
      showToast('Password recovery instructions sent', 'info');
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/signin" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-soft)] hover:text-[var(--text)] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
          <div
            className="flex justify-center mb-1 cursor-pointer"
            onDoubleClick={() => window.location.reload()}
            title="Double-click to refresh"
          >
            <LogoMark size={48} onDoubleClick={() => window.location.reload()} />
          </div>
          <h1 className="text-xl font-semibold text-[var(--text)] tracking-tight">
            Reset your password
          </h1>
          <p className="text-xs text-[var(--text-soft)]">
            Enter your email to receive a secure recovery code.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1">
          {submitted ? (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="w-8 h-8 text-[var(--success)] mx-auto" />
              <h3 className="text-sm font-semibold text-[var(--text)]">Check your email</h3>
              <p className="text-xs text-[var(--text-soft)] leading-relaxed">
                We sent a secure password reset link to <strong>{email}</strong>.
              </p>
              <Link href="/signin">
                <Button variant="secondary" size="sm" className="w-full mt-2">
                  Return to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <Input
                label="Registered email address"
                type="email"
                placeholder="student@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />

              <Button
                type="submit"
                variant="cta"
                size="md"
                className="w-full"
                isLoading={isLoading}
              >
                Send Reset Link
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
