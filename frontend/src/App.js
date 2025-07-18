import React, { useState } from 'react';
import EducatorSignup from './components/auth/EducatorSignup';
import EducatorLogin from './components/auth/EducatorLogin';
import ForgotPassword from './components/auth/ForgotPassword';
import ResetPassword from './components/auth/ResetPassword';
import Dashboard from './components/dashboard/Dashboard';
import Game from './components/game/Game';
import GameEditorPage from './pages/GameEditorPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useEffect } from 'react';
import 'react-toastify/dist/ReactToastify.css';

function AppContent() {
  const [currentView, setCurrentView] = useState('signup');
  const [resetToken, setResetToken] = useState(null);
  const { isAuthenticated, isLoading } = useAuth();

  const handleLoginSuccess = () => {
    setCurrentView('dashboard');
  };

  const handleSignupSuccess = () => {
    setCurrentView('dashboard');
  };

  useEffect(() => {
    // Check if URL indicates game path (no auth required)
    if (window.location.pathname === '/game') {
      setCurrentView('game');
      return;
    }
    
    // Check if URL indicates game editor path (requires auth)
    if (window.location.pathname === '/game-editor') {
      setCurrentView('game-editor');
      return;
    }
    
    // Check if URL has reset token
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      setResetToken(token);
      setCurrentView('reset-password');
      return;
    }
    
    // For other routes, check authentication
    if (!isLoading) {
      if (isAuthenticated) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('login');
      }
    }
  }, [isAuthenticated, isLoading]);
  
  return (
    <>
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
          onForgotPasswordClick={() => setCurrentView('forgot-password')}
        />
      )}
      
      {currentView === 'forgot-password' && (
        <ForgotPassword 
          onBackToLogin={() => setCurrentView('login')}
        />
      )}
      
      {currentView === 'reset-password' && (
        <ResetPassword 
          token={resetToken}
          onBackToLogin={() => setCurrentView('login')}
        />
      )}
      
      {currentView === 'dashboard' && (
        <ProtectedRoute fallback={<EducatorLogin onLoginSuccess={handleLoginSuccess} onSignupClick={() => setCurrentView('signup')} />}>
          <Dashboard setCurrentView={setCurrentView} />
        </ProtectedRoute>
      )}
      
      {currentView === 'game' && (
        <Game />
      )}
      
      {currentView === 'game-editor' && (
        <ProtectedRoute fallback={<EducatorLogin onLoginSuccess={handleLoginSuccess} onSignupClick={() => setCurrentView('signup')} />}>
          <GameEditorPage />
        </ProtectedRoute>
      )}
    </>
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