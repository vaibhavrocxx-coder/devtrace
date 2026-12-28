import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getStoredToken } from '../../services/api';
import { LoadingState } from '../../components/feedback/StateViews';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const token = getStoredToken();

  if (loading && !user && !token) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--dt-bg-page, var(--dt-bg))',
        }}
      >
        <LoadingState label="Checking session..." variant="minimal" />
      </div>
    );
  }

  // If user is not logged in and auth check finished, redirect to login
  if (!loading && !user && !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
