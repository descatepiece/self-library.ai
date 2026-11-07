import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { API_BASE_URL } from '../../lib/http';

interface GoogleSignInButtonProps {
  label?: string;
  className?: string;
  onSuccess?: () => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  label = 'Continue with Google',
  className = '',
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const { signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const [, setLocation] = useLocation();

  const handleGoogleClick = async () => {
    try {
      setLoading(true);
      // If running with mock API, use simulated Google login
      if (import.meta.env.VITE_USE_MOCK_API === 'true') {
        await signInWithGoogle();
        showToast('Signed in with Google successfully!', 'success');
        if (onSuccess) {
          onSuccess();
        } else {
          const returnTo = sessionStorage.getItem('selflib_return_to');
          sessionStorage.removeItem('selflib_return_to');
          setLocation(returnTo && returnTo.startsWith('/app') ? returnTo : '/app');
        }
        return;
      }

      // Direct redirect to Google login consent screen
      const targetApi = API_BASE_URL.replace(/\/$/, '');
      const clientOrigin = window.location.origin;
      const googleClientId =
        import.meta.env.VITE_GOOGLE_CLIENT_ID ||
        '1007896954445-f6ahua8obi77g7829eummsg22ovkvt5r.apps.googleusercontent.com';

      const redirectUri = `${targetApi}/v1/auth/google/callback`;
      const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      googleUrl.searchParams.set('client_id', googleClientId);
      googleUrl.searchParams.set('redirect_uri', redirectUri);
      googleUrl.searchParams.set('response_type', 'code');
      googleUrl.searchParams.set('scope', 'openid email profile');
      googleUrl.searchParams.set('prompt', 'select_account');
      googleUrl.searchParams.set('state', btoa(clientOrigin));

      window.location.assign(googleUrl.toString());
    } catch (err: any) {
      showToast(err?.message || 'Google sign in failed. Please try again.', 'error');
      setLoading(false);
    }
  };

  const handleGitHubClick = () => {
    if (import.meta.env.VITE_USE_MOCK_API === 'true') {
      showToast('GitHub login requires live backend mode (VITE_USE_MOCK_API=false).', 'info');
      return;
    }
    const targetApi = API_BASE_URL.replace(/\/$/, '');
    const clientOrigin = window.location.origin;
    const githubClientId = import.meta.env.VITE_GITHUB_CLIENT_ID || 'Ov23licJCCaiGd3lqFVo';

    const redirectUri = `${targetApi}/v1/auth/github/callback`;
    const githubUrl = new URL('https://github.com/login/oauth/authorize');
    githubUrl.searchParams.set('client_id', githubClientId);
    githubUrl.searchParams.set('redirect_uri', redirectUri);
    githubUrl.searchParams.set('scope', 'read:user user:email');
    githubUrl.searchParams.set('state', btoa(clientOrigin));

    window.location.assign(githubUrl.toString());
  };

  return (
    <div className="space-y-2.5">
      {/* Primary Google Login Button */}
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={loading}
        className={`w-full py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] text-xs font-semibold shadow-sm flex items-center justify-center gap-3 transition-all cursor-pointer hover:border-[var(--text-soft)] active:scale-[0.99] disabled:opacity-60 ${className}`}
      >
        {/* Official Multi-Color Google G SVG */}
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.14C3.25 21.27 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.59H1.26C.46 8.18 0 10.03 0 12s.46 3.82 1.26 5.41l4.02-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.73 1.26 6.59l4.02 3.14c.95-2.83 3.6-4.98 6.72-4.98z"
          />
        </svg>
        <span>{loading ? 'Connecting with Google...' : label}</span>
      </button>

      {/* GitHub OAuth Button (100% Free) */}
      <button
        type="button"
        onClick={handleGitHubClick}
        className="w-full py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)] text-[var(--text)] text-xs font-semibold shadow-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer hover:border-[var(--text-soft)] active:scale-[0.99]"
        title="Sign in with GitHub"
      >
        <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
        </svg>
        <span>Continue with GitHub</span>
      </button>
    </div>
  );
};

