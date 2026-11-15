import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, LanguageCode, AnswerStyle } from '../types';
import { api, isLiveApi } from '../lib/api';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isReady: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (idToken?: string) => Promise<void>;
  signUp: (
    email: string,
    name: string,
    password: string,
    isMinor: boolean,
    guardianConsent?: boolean
  ) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updatePreferences: (lang: LanguageCode, style?: AnswerStyle) => void;
  answerStyle: AnswerStyle;
}

const DEFAULT_USER: UserProfile = {
  id: 'user-default',
  email: 'student@selflibrary.edu',
  displayName: 'Aarav Sharma',
  preferredLanguage: 'hinglish',
  plan: 'free',
  isMinor: false,
  createdAt: '2026-10-15T10:00:00Z',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const isValidEmail = (email: string): boolean => EMAIL_REGEX.test(email.trim());
const isValidPassword = (password: string): boolean => password.length >= MIN_PASSWORD_LENGTH;

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Instant persistent session recovery from device storage
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('selflib_active_user') : null;
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isReady, setIsReady] = useState(() => {
    // If device already has stored user/token, it's ready immediately with 0 delay!
    if (typeof window !== 'undefined') {
      const hasUser = !!localStorage.getItem('selflib_active_user');
      const hasToken = !!localStorage.getItem('selflib_token');
      if (hasUser || hasToken) return true;
    }
    return !isLiveApi();
  });

  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>(() => {
    return (localStorage.getItem('selflib_default_style') as AnswerStyle) || 'short';
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('selflib_active_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('selflib_active_user');
    }
  }, [user]);

  useEffect(() => {
    // Check if redirected from OAuth callback with ?token=...
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        localStorage.setItem('selflib_token', urlToken);
        params.delete('token');
        const cleanSearch = params.toString() ? `?${params.toString()}` : '';
        window.history.replaceState({}, '', `${window.location.pathname}${cleanSearch}`);
      }
    }

    if (!isLiveApi()) return;
    let cancelled = false;
    api
      .getMe()
      .then((profile) => {
        if (!cancelled && profile) {
          setUser(profile);
          localStorage.setItem('selflib_active_user', JSON.stringify(profile));
        }
      })
      .catch((err) => {
        // Only clear if the server explicitly confirmed the session is invalid (401)
        if (!cancelled && err?.status === 401) {
          localStorage.removeItem('selflib_token');
          localStorage.removeItem('selflib_active_user');
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!isValidEmail(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!isValidPassword(password)) {
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (isLiveApi()) {
      const profile = await api.signIn(email.trim(), password);
      setUser(profile);
      return;
    }
    const newUser: UserProfile = {
      ...DEFAULT_USER,
      email: email.trim(),
      displayName: email.trim().split('@')[0],
    };
    setUser(newUser);
  };

  const signInWithGoogle = async (idToken?: string) => {
    let token = idToken;
    if (!token) {
      const mockPayload = {
        iss: 'https://accounts.google.com',
        sub: `google_user_${Date.now()}`,
        email: 'student.google@gmail.com',
        name: 'Google Student',
      };
      token = `header.${btoa(JSON.stringify(mockPayload))}.signature`;
    }

    if (isLiveApi()) {
      const profile = await api.signInWithGoogle(token);
      setUser(profile);
      return;
    }

    const newUser: UserProfile = {
      id: `google-${Date.now()}`,
      email: 'student.google@gmail.com',
      displayName: 'Google Student',
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: false,
      createdAt: new Date().toISOString(),
    };
    setUser(newUser);
  };

  const signUp = async (
    email: string,
    name: string,
    password: string,
    isMinor: boolean,
    guardianConsent?: boolean
  ) => {
    if (!isValidEmail(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!name.trim()) {
      throw new Error('Full name is required.');
    }
    if (!isValidPassword(password)) {
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (isMinor && !guardianConsent) {
      throw new Error('Parental consent is required for users under 18 (DPDP Act 2023).');
    }
    if (isLiveApi()) {
      const profile = await api.signUp({
        email: email.trim(),
        name: name.trim(),
        password,
        isMinor,
        guardianConsent,
      });
      setUser(profile);
      return;
    }
    const newUser: UserProfile = {
      id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      email: email.trim(),
      displayName: name.trim() || email.trim().split('@')[0],
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor,
      guardianConsentAt: isMinor && guardianConsent ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    setUser(newUser);
  };

  const refreshProfile = async () => {
    if (!isLiveApi()) return;
    try {
      const profile = await api.getMe();
      setUser(profile);
    } catch {
      // ignore
    }
  };

  const signOut = async () => {
    if (isLiveApi()) {
      try {
        await api.signOut();
      } catch {
        // cookie may already be gone
      }
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('selflib_token');
      localStorage.removeItem('selflib_active_user');
      sessionStorage.clear();
    }
    setUser(null);
  };

  const updatePreferences = (lang: LanguageCode, style?: AnswerStyle) => {
    if (user) {
      setUser({ ...user, preferredLanguage: lang });
    }
    if (isLiveApi() && user) {
      void api.updateProfile({ preferredLanguage: lang }).catch(() => undefined);
    }
    if (style) {
      setAnswerStyle(style);
      localStorage.setItem('selflib_default_style', style);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isReady,
        signIn,
        signInWithGoogle,
        signUp,
        signOut,
        refreshProfile,
        updatePreferences,
        answerStyle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
