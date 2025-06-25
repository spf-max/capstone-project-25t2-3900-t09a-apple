import React, { useState } from 'react';
import EducatorSignup from './components/auth/EducatorSignup';
import EducatorLogin from './components/auth/EducatorLogin';
import Dashboard from './components/dashboard/Dashboard';
import LoadingErrorWrapper from './components/common/LoadingErrorWrapper';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useEffect } from 'react';

function AppContent() {
  const [currentView, setCurrentView] = useState('signup');
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState(null);
  const { isAuthenticated, isLoading } = useAuth();

  const handleLoginSuccess = () => {
    setCurrentView('dashboard');
  };

  const handleSignupSuccess = () => {
    setCurrentView('dashboard');
  };

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        setCurrentView("dashboard");
      } else {
        setCurrentView("login");
      }
    }
  }, [isAuthenticated, isLoading]);
  
  return (
    <LoadingErrorWrapper 
      isLoading={globalLoading} 
      error={globalError}
      onRetry={() => {
        setGlobalError(null);
      }}
    >
      {currentView === 'signup' && (
        <EducatorSignup 
          onSignupSuccess={handleSignupSuccess}
          onLoginClick={() => setCurrentView('login')}
        />
      )}
      
      {currentView === 'login' && (
        <EducatorLogin 
          onLoginSuccess={handleLoginSuccess}
          onSignupClick={() => setCurrentView('signup')}
        />
      )}
      
      {currentView === 'dashboard' && (
        <ProtectedRoute fallback={<EducatorLogin onLoginSuccess={handleLoginSuccess} onSignupClick={() => setCurrentView('signup')} />}>
          <Dashboard />
        </ProtectedRoute>
      )}
    </LoadingErrorWrapper>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;