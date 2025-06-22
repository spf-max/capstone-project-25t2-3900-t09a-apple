import React, { useState } from 'react';
import EducatorSignup from './components/auth/EducatorSignup';
import EducatorLogin from './components/auth/EducatorLogin';
import Dashboard from './components/dashboard/Dashboard';
import LoadingErrorWrapper from './components/common/LoadingErrorWrapper';

function App() {
  const [currentView, setCurrentView] = useState('signup');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState(null);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentView('dashboard');
  };

  const handleSignupSuccess = () => {
    setIsAuthenticated(true);
    setCurrentView('dashboard');
  };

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
        <Dashboard />
      )}
    </LoadingErrorWrapper>
  );
}

export default App;