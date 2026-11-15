import React from 'react';
import { Route, Switch, Redirect } from 'wouter';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { AuthGate, GuestOnly } from './components/layout/AuthGate';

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
import { DesignSystemPage } from './pages/dev/DesignSystemPage';
import { StatesDevPage } from './pages/dev/StatesDevPage';
import { AdminPage } from './pages/admin/AdminPage';
import { I18nProvider } from './lib/i18n';
import { useAuth } from './context/AuthContext';

const RootRoute: React.FC = () => {
  const { isAuthenticated, isReady } = useAuth();

  // If already authenticated on this device, bypass landing and go straight to Dashboard!
  if (isReady && isAuthenticated) {
    return <Redirect to="/app" />;
  }

  return (
    <PublicLayout>
      <HomePage />
    </PublicLayout>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <LibraryProvider>
            <Switch>
              {/* Dev Design System Routes */}
              <Route path="/design-system">
                <DesignSystemPage />
              </Route>
              <Route path="/design-system/states">
                <StatesDevPage />
              </Route>

            {/* Admin Console Route */}
            <Route path="/admin">
              <AdminPage />
            </Route>

            {/* Public Marketing Routes */}
            <Route path="/">
              <RootRoute />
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
            <Route path="/signin">
              <GuestOnly>
                <SignInPage />
              </GuestOnly>
            </Route>
            <Route path="/signup">
              <GuestOnly>
                <SignUpPage />
              </GuestOnly>
            </Route>
            <Route path="/forgot-password">
              <GuestOnly>
                <ForgotPasswordPage />
              </GuestOnly>
            </Route>

            {/* Authenticated Application Shell Routes */}
            <Route path="/app">
              <AuthGate>
                <DashboardPage />
              </AuthGate>
            </Route>

            <Route path="/app/libraries">
              <AuthGate>
                <LibrariesPage />
              </AuthGate>
            </Route>

            <Route path="/app/libraries/:id">
              <AuthGate>
                <LibraryDetailPage />
              </AuthGate>
            </Route>

            <Route path="/app/ask">
              <AuthGate>
                <AskYourNotesPage />
              </AuthGate>
            </Route>

            <Route path="/app/tests">
              <AuthGate>
                <MockTestsPage />
              </AuthGate>
            </Route>

            <Route path="/app/tests/:id/take">
              <AuthGate>
                <ActiveTestPage />
              </AuthGate>
            </Route>

            <Route path="/app/tests/:id/results">
              <AuthGate>
                <TestResultPage />
              </AuthGate>
            </Route>

            <Route path="/app/notes">
              <AuthGate>
                <NotesStudioPage />
              </AuthGate>
            </Route>

            <Route path="/app/progress">
              <AuthGate>
                <ProgressPage />
              </AuthGate>
            </Route>

            <Route path="/app/settings">
              <AuthGate>
                <SettingsPage />
              </AuthGate>
            </Route>

            {/* Fallback to Home */}
            <Route>
              <Redirect to="/" />
            </Route>
          </Switch>
        </LibraryProvider>
      </AuthProvider>
    </ToastProvider>
    </I18nProvider>
  </ThemeProvider>
  );
};
