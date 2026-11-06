import React from 'react';
import { Redirect } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { AppShell } from './AppShell';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isReady } = useAuth();

  if (!isReady) {
    return <div className="min-h-screen bg-[var(--bg)]" aria-busy="true" />;
  }

  if (!isAuthenticated) {
    return <Redirect to="/signin" />;
  }

  return <AppShell>{children}</AppShell>;
};

export const GuestOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isReady } = useAuth();

  if (!isReady) {
    return <div className="min-h-screen bg-[var(--bg)]" aria-busy="true" />;
  }

  if (isAuthenticated) {
    return <Redirect to="/app" />;
  }

  return <>{children}</>;
};
