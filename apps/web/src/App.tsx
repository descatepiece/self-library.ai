import React from 'react';
import { Route, Switch, Redirect } from 'wouter';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { AppShell } from './components/layout/AppShell';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { PricingPage } from './pages/public/PricingPage';
import { AboutPage } from './pages/public/AboutPage';
import { PrivacyPage } from './pages/public/PrivacyPage';

// Auth Pages
import { SignInPage } from './pages/auth/SignInPage';
import { SignUpPage } from './pages/auth/SignUpPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// App Pages
import { DashboardPage } from './pages/app/DashboardPage';
import { LibrariesPage } from './pages/app/LibrariesPage';
import { LibraryDetailPage } from './pages/app/LibraryDetailPage';
import { AskYourNotesPage } from './pages/app/AskYourNotesPage';
import { MockTestsPage } from './pages/app/MockTestsPage';
import { ActiveTestPage } from './pages/app/ActiveTestPage';
import { TestResultPage } from './pages/app/TestResultPage';
import { NotesStudioPage } from './pages/app/NotesStudioPage';
import { ProgressPage } from './pages/app/ProgressPage';
import { SettingsPage } from './pages/app/SettingsPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
          <Switch>
            {/* Public Marketing Routes */}
            <Route path="/">
              <PublicLayout>
                <HomePage />
              </PublicLayout>
            </Route>

            <Route path="/features">
              <PublicLayout>
                <FeaturesPage />
              </PublicLayout>
            </Route>

            <Route path="/pricing">
              <PublicLayout>
                <PricingPage />
              </PublicLayout>
            </Route>

            <Route path="/about">
              <PublicLayout>
                <AboutPage />
              </PublicLayout>
            </Route>

            <Route path="/privacy">
              <PublicLayout>
                <PrivacyPage />
              </PublicLayout>
            </Route>

            {/* Authentication Routes */}
            <Route path="/signin" component={SignInPage} />
            <Route path="/signup" component={SignUpPage} />
            <Route path="/forgot-password" component={ForgotPasswordPage} />

            {/* Authenticated Application Shell Routes */}
            <Route path="/app">
              <AppShell>
                <DashboardPage />
              </AppShell>
            </Route>

            <Route path="/app/libraries">
              <AppShell>
                <LibrariesPage />
              </AppShell>
            </Route>

            <Route path="/app/libraries/:id">
              <AppShell>
                <LibraryDetailPage />
              </AppShell>
            </Route>

            <Route path="/app/ask">
              <AppShell>
                <AskYourNotesPage />
              </AppShell>
            </Route>

            <Route path="/app/tests">
              <AppShell>
                <MockTestsPage />
              </AppShell>
            </Route>

            <Route path="/app/tests/:id/take">
              <AppShell>
                <ActiveTestPage />
              </AppShell>
            </Route>

            <Route path="/app/tests/:id/results">
              <AppShell>
                <TestResultPage />
              </AppShell>
            </Route>

            <Route path="/app/notes">
              <AppShell>
                <NotesStudioPage />
              </AppShell>
            </Route>

            <Route path="/app/progress">
              <AppShell>
                <ProgressPage />
              </AppShell>
            </Route>

            <Route path="/app/settings">
              <AppShell>
                <SettingsPage />
              </AppShell>
            </Route>

            {/* Fallback to Home */}
            <Route>
              <Redirect to="/" />
            </Route>
          </Switch>
        </LibraryProvider>
      </AuthProvider>
    </ToastProvider>
  </ThemeProvider>
  );
};
