import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requiredRole 
}) => {
  const { isAuthenticated, user, loading, legalLoaded, needsLegalAcceptance } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (user?.needsAccountSetup && location.pathname !== '/finish-setup') {
    return <Navigate to="/finish-setup" replace />;
  }

  if (!legalLoaded) {
    return <div>Loading...</div>;
  }

  // Finishing setup includes accepting the documents, so that page is the only other place allowed without it.
  if (needsLegalAcceptance && location.pathname !== '/finish-setup' && location.pathname !== '/accept-terms') {
    return <Navigate to="/accept-terms" replace />;
  }

  if (requiredRole && !user?.roles.includes(requiredRole)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};