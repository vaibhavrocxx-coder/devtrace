import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './features/auth/AuthProvider';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { ThemeProvider } from './features/theme/ThemeContext';
import { ToastProvider } from './components/feedback/ToastContext';
import { LoadingState } from './components/feedback/StateViews';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { AppLayout } from './layouts/AppLayout';

// Route-Level Code Splitting (Section 20.1)
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ProfileSetupPage = lazy(() =>
  import('./pages/auth/ProfileSetupPage').then((m) => ({ default: m.ProfileSetupPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/projects/ProjectDetailPage').then((m) => ({ default: m.default || m.ProjectDetailPage }))
);
const IssuesPage = lazy(() =>
  import('./pages/issues/IssuesPage').then((m) => ({ default: m.IssuesPage }))
);
const IssueDetailPage = lazy(() =>
  import('./pages/issues/IssueDetailPage').then((m) => ({ default: m.IssueDetailPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <ErrorBoundary>
              <Suspense
                fallback={
                  <div style={{ padding: 32, maxWidth: 720, margin: '0 auto' }}>
                    <LoadingState label="Loading DevTrace..." variant="minimal" />
                  </div>
                }
              >
                <Routes>
                  {/* Public Auth Routes */}
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />

                  {/* Profile Setup (Protected) */}
                  <Route
                    path="/profile-setup"
                    element={
                      <ProtectedRoute>
                        <ProfileSetupPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Main Authenticated Application Shell */}
                  <Route
                    element={
                      <ProtectedRoute>
                        <AppLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/projects" element={<ProjectsPage />} />
                    <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
                    <Route path="/issues" element={<IssuesPage />} />
                    <Route path="/issues/:issueId" element={<IssueDetailPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>

                  {/* Default Redirect */}
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
