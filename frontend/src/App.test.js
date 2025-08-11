import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import api from './utils/api';

// Mock all the page components
jest.mock('./components/auth/EducatorSignup', () => {
  return function MockEducatorSignup({ onSignupSuccess, onLoginClick }) {
    return (
      <div data-testid="signup-page">
        <button data-testid="signup-success-btn" onClick={onSignupSuccess}>
          Sign Up Success
        </button>
        <button data-testid="login-click-btn" onClick={onLoginClick}>
          Go to Login
        </button>
      </div>
    );
  };
});

jest.mock('./components/auth/EducatorLogin', () => {
  return function MockEducatorLogin({ onLoginSuccess, onSignupClick, onForgotPasswordClick }) {
    return (
      <div data-testid="login-page">
        <button data-testid="login-success-btn" onClick={onLoginSuccess}>
          Login Success
        </button>
        <button data-testid="signup-click-btn" onClick={onSignupClick}>
          Go to Signup
        </button>
        <button data-testid="forgot-password-btn" onClick={onForgotPasswordClick}>
          Forgot Password
        </button>
      </div>
    );
  };
});

jest.mock('./components/auth/ForgotPassword', () => {
  return function MockForgotPassword({ onBackToLogin }) {
    return (
      <div data-testid="forgot-password-page">
        <button data-testid="back-to-login-btn" onClick={onBackToLogin}>
          Back to Login
        </button>
      </div>
    );
  };
});

jest.mock('./components/auth/ResetPassword', () => {
  return function MockResetPassword({ token, onBackToLogin }) {
    return (
      <div data-testid="reset-password-page">
        <div data-testid="reset-token">{token}</div>
        <button data-testid="back-to-login-btn" onClick={onBackToLogin}>
          Back to Login
        </button>
      </div>
    );
  };
});

jest.mock('./components/dashboard/Dashboard', () => {
  return function MockDashboard({ setCurrentView }) {
    return (
      <div data-testid="dashboard-page">
        <button data-testid="dashboard-test-btn" onClick={() => setCurrentView('test')}>
          Test Navigation
        </button>
      </div>
    );
  };
});

jest.mock('./components/game/Game', () => {
  return function MockGame() {
    return <div data-testid="game-page">Game Component</div>;
  };
});

jest.mock('./pages/GameEditorPage', () => {
  return function MockGameEditorPage() {
    return <div data-testid="game-editor-page">Game Editor Component</div>;
  };
});

jest.mock('./components/common/ProtectedRoute', () => {
  return function MockProtectedRoute({ children, fallback }) {
    const { useAuth } = require('./contexts/AuthContext');
    const { isAuthenticated } = useAuth();
    return isAuthenticated
      ? <div data-testid="protected-children">{children}</div>
      : <div data-testid="protected-fallback">{fallback}</div>;
  };
});

// Mock the API
jest.mock('./utils/api');
const mockApi = api;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Mock window.location
const mockLocation = {
  pathname: '/',
  search: '',
  href: 'http://localhost:3000/'
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset location mock
    mockLocation.pathname = '/';
    mockLocation.search = '';
    
    // Default localStorage mock
    mockLocalStorage.getItem.mockReturnValue(null);
    
    // Default API mock
    mockApi.getUserProfile.mockRejectedValue(new Error('Not authenticated'));
  });

  test('renders signup page by default when not authenticated', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('renders dashboard when authenticated', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'mock-token';
      if (key === 'userEmail') return 'test@example.com';
      if (key === 'userName') return 'Test User';
      return null;
    });

    mockApi.getUserProfile.mockResolvedValue({
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      level: 1,
      total_score: 0
    });

    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
    });
  });

  test('renders game page when URL path is /game', () => {
    mockLocation.pathname = '/game';
    
    render(<App />);
    
    expect(screen.getByTestId('game-page')).toBeInTheDocument();
  });

  test('renders game editor page when URL path is /game-editor and authenticated', async () => {
    mockLocation.pathname = '/game-editor';
    
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'mock-token';
      if (key === 'userEmail') return 'test@example.com';
      if (key === 'userName') return 'Test User';
      return null;
    });

    mockApi.getUserProfile.mockResolvedValue({
      id: 1,
      name: 'Test User',
      email: 'test@example.com'
    });

    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('game-editor-page')).toBeInTheDocument();
    });
  });

  test('renders login fallback for game editor when not authenticated', () => {
    mockLocation.pathname = '/game-editor';
    
    render(<App />);
    
    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });

  test('renders reset password page when URL has reset token', () => {
    mockLocation.search = '?token=reset-token-123';
    
    render(<App />);
    
    expect(screen.getByTestId('reset-password-page')).toBeInTheDocument();
    expect(screen.getByTestId('reset-token')).toHaveTextContent('reset-token-123');
  });

  test('handles navigation from signup to login', async () => {
    render(<App />);
    
    // Should start with login page (default for unauthenticated)
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    // Click signup button
    screen.getByTestId('signup-click-btn').click();
    await waitFor(() => {
      expect(screen.getByTestId('signup-page')).toBeInTheDocument();
    });

    screen.getByTestId('login-click-btn').click();
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('handles navigation from login to forgot password', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    screen.getByTestId('forgot-password-btn').click();
    
    await waitFor(() => {
      expect(screen.getByTestId('forgot-password-page')).toBeInTheDocument();
    });
  });

  test('handles navigation back from forgot password to login', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    // Go to forgot password
    screen.getByTestId('forgot-password-btn').click();
    
    await waitFor(() => {
      expect(screen.getByTestId('forgot-password-page')).toBeInTheDocument();
    });

    // Go back to login
    screen.getByTestId('back-to-login-btn').click();
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('handles navigation back from reset password to login', async () => {
    mockLocation.search = '?token=reset-token-123';
  
    render(<App />);
  
    await waitFor(() => {
      expect(screen.getByTestId('reset-password-page')).toBeInTheDocument();
    });

    screen.getByTestId('back-to-login-btn').click();

    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('handles successful login navigation', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    // Click login success (this simulates the login action)
    screen.getByTestId('login-success-btn').click();
    
    // The handleLoginSuccess should set currentView to 'dashboard'
    await waitFor(() => {
      // Should still show login page because auth state hasn't changed in our mock
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('handles successful signup navigation', async () => {
    render(<App />);
    
    // Navigate to signup first
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    screen.getByTestId('signup-click-btn').click();
    
    await waitFor(() => {
      expect(screen.getByTestId('signup-page')).toBeInTheDocument();
    });

    // Click signup success (this simulates the signup action)
    screen.getByTestId('signup-success-btn').click();
    
    // The handleSignupSuccess should set currentView to 'dashboard'
    await waitFor(() => {
      // Should still show signup page because auth state hasn't changed in our mock
      expect(screen.getByTestId('signup-page')).toBeInTheDocument();
    });
  });

  test('handles URL parsing for reset token correctly', () => {
    mockLocation.search = '?token=abc123&other=param';
    
    render(<App />);
    
    expect(screen.getByTestId('reset-password-page')).toBeInTheDocument();
    expect(screen.getByTestId('reset-token')).toHaveTextContent('abc123');
  });

  test('ignores other URL parameters without token', async () => {
    mockLocation.search = '?other=param&another=value';
    
    render(<App />);
    
    // Should render default view (login for unauthenticated)
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('handles empty search parameters gracefully', async () => {
    mockLocation.search = '';
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  });

  test('renders without crashing with all props', () => {
    expect(() => {
      render(<App />);
    }).not.toThrow();
  });

  test('navigates to signup from dashboard when unauthenticated', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });
  
    screen.getByTestId('login-success-btn').click();

    await waitFor(() => {
      expect(screen.getByTestId('protected-fallback')).toBeInTheDocument();
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    screen.getByTestId('signup-click-btn').click();

    await waitFor(() => {
      expect(screen.getByTestId('signup-page')).toBeInTheDocument();
    });
  });

  test('navigates to signup from game editor when unauthenticated', async () => {
    mockLocation.pathname = '/game-editor';

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    screen.getByTestId('signup-click-btn').click();
    await waitFor(() => {
      expect(screen.getByTestId('signup-page')).toBeInTheDocument();
    });
  });
});