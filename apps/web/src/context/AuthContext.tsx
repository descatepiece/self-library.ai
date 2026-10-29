import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, LanguageCode, AnswerStyle } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  signIn: (email: string) => Promise<void>;
  signUp: (email: string, name: string, isMinor: boolean) => Promise<void>;
  signOut: () => void;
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

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('selflib_active_user');
    return saved ? JSON.parse(saved) : DEFAULT_USER;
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

  const signIn = async (email: string) => {
    const newUser: UserProfile = {
      ...DEFAULT_USER,
      email,
      displayName: email.split('@')[0],
    };
    setUser(newUser);
  };

  const signUp = async (email: string, name: string, isMinor: boolean) => {
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      email,
      displayName: name || email.split('@')[0],
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor,
      guardianConsentAt: isMinor ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    setUser(newUser);
  };

  const signOut = () => {
    setUser(null);
  };

  const updatePreferences = (lang: LanguageCode, style?: AnswerStyle) => {
    if (user) {
      setUser({ ...user, preferredLanguage: lang });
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
        signIn,
        signUp,
        signOut,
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

