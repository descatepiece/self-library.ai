import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ShieldCheck } from 'lucide-react';
import { LogoMark } from '../../components/shared/LogoMark';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';

export const SignInPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get('error');
    const reasonParam = params.get('reason');
    if (errorParam) {
      const errorMessages: Record<string, string> = {
        google_not_configured: 'Google OAuth Client ID is missing. Add GOOGLE_CLIENT_ID to environment variables.',
        google_token_exchange_failed: 'Google sign in failed. Ensure GOOGLE_CLIENT_SECRET is set in Render Environment Variables and the callback URI is added in Google Cloud Console.',
        google_userinfo_failed: 'Could not fetch Google profile.',
        google_no_email: 'Google account did not provide an email address.',
        google_callback_error: 'An error occurred during Google sign in.',
        github_not_configured: 'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET.',
        github_token_exchange_failed: 'GitHub sign in failed. Check your GitHub App redirect URI.',
        access_denied: 'Sign in was cancelled.',
      };
      let msg = errorMessages[errorParam] || `Sign in failed: ${errorParam}`;
      if (reasonParam) {
        msg += ` (${reasonParam})`;
      }
      showToast(msg, 'error');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    try {
      setIsLoading(true);
      await signIn(email, password);
      showToast('Signed in successfully', 'success');
      const returnTo = sessionStorage.getItem('selflib_return_to');
      sessionStorage.removeItem('selflib_return_to');
      setLocation(returnTo && returnTo.startsWith('/app') ? returnTo : '/app');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to sign in. Check your email and password.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand with 48px mark (DESIGN.md #3) — double-click to refresh */}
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
            Sign in to your study library
          </h1>
          <p className="text-xs text-[var(--text-soft)]">
            Apne notes, apni bhasha, strictly grounded answers.
          </p>
        </div>

        {/* Card */}
        <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
          {/* Primary Google Login Button */}
          <GoogleSignInButton label="Sign in with Google" />

          {/* Divider */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border)]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[var(--surface)] px-2 text-[11px] text-[var(--text-soft)] font-medium">
                or continue with email
              </span>
            </div>
          </div>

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
              <Link href="/forgot-password" className="text-[var(--primary)] hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="cta"
              size="md"
              className="w-full mt-2"
              isLoading={isLoading}
            >
              Sign In
            </Button>
          </form>

          <div className="pt-3 border-t border-[var(--border)] text-center text-xs text-[var(--text-soft)]">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-[var(--primary)] font-semibold hover:underline">
              Create an account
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
