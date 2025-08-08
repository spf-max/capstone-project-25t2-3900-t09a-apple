import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingErrorWrapper from './LoadingErrorWrapper';

const ProtectedRoute = ({ children, fallback }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingErrorWrapper isLoading={true} />;
  }

  if (!isAuthenticated) {
    return fallback || <div>Please log in to access this page.</div>;
  }

  return children;
};

export default ProtectedRoute;