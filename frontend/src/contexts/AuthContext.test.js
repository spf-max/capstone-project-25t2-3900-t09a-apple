import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import api from '../utils/api';

// Mock the API
jest.mock('../utils/api');
const mockApi = api;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Test component that uses AuthContext
const TestComponent = () => {
  const { 
    isAuthenticated,
    isLoading,
    user, 
    login, 
    logout,
    avatarSeed,
    checkAuthStatus,
    updateUserProfile,
    refreshUserProfile
  } = useAuth();

  return (
    <div>
      <div data-testid="loading">{isLoading ? 'true' : 'false'}</div>
      <div data-testid="authenticated">{isAuthenticated ? 'true' : 'false'}</div>
      <div data-testid="user">{user ? JSON.stringify(user) : 'null'}</div>
      <div data-testid="avatar-seed">{avatarSeed || 'no-avatar'}</div>
      
      <button 
        data-testid="login-btn" 
        onClick={() => login('mock-token', 'test@example.com')}
      >
        Login
      </button>
      
      <button data-testid="logout-btn" onClick={logout}>
        Logout
      </button>

      <button 
        data-testid="check-auth-btn" 
        onClick={checkAuthStatus}
      >
        Check Auth
      </button>

      <button 
        data-testid="update-profile-btn" 
        onClick={() => updateUserProfile({ name: 'Updated Name', email: 'updated@test.com' })}
      >
        Update Profile
      </button>

      <button 
        data-testid="refresh-profile-btn" 
        onClick={refreshUserProfile}
      >
        Refresh Profile
      </button>
    </div>
  );
};

const renderWithAuthProvider = (component) => {
  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();
    mockLocalStorage.clear.mockClear();
    mockApi.getUserProfile.mockClear();
    mockApi.updateUserProfile.mockClear();
  });

  test('provides default authentication state', async () => {
    renderWithAuthProvider(<TestComponent />);
    
    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('user')).toHaveTextContent('null');
    expect(screen.getByTestId('avatar-seed')).toHaveTextContent('default');
  });

  test('restores authentication state from localStorage on mount', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'existing-token';
      if (key === 'userEmail') return 'existing@example.com';
      if (key === 'userName') return 'Existing User';
      return null;
    });

    const mockUserProfile = { 
      id: 1, 
      name: 'Existing User', 
      email: 'existing@example.com',
      level: 2,
      total_score: 100
    };
    
    mockApi.getUserProfile.mockResolvedValue(mockUserProfile);

    renderWithAuthProvider(<TestComponent />);

    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    const userText = screen.getByTestId('user').textContent;
    const user = JSON.parse(userText);
    expect(user.name).toBe('Existing User');
    expect(user.email).toBe('existing@example.com');
    expect(user.level).toBe(2);
    expect(user.total_score).toBe(100);
  });

  test('handles profile fetch failure during initialization', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'invalid-token';
      if (key === 'userEmail') return 'fallback@example.com';
      if (key === 'userName') return 'Fallback User';
      return null;
    });

    mockApi.getUserProfile.mockRejectedValue(new Error('Unauthorized'));

    renderWithAuthProvider(<TestComponent />);

    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });

    // Should fallback to localStorage data when profile fetch fails
    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    const userText = screen.getByTestId('user').textContent;
    const user = JSON.parse(userText);
    expect(user.name).toBe('Fallback User');
    expect(user.email).toBe('fallback@example.com');
    expect(user.level).toBe(1); // default value
    expect(user.total_score).toBe(0); // default value
  });

  test('handles successful login', async () => {
    const mockUserProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 1,
      total_score: 0
    };
    
    mockApi.getUserProfile.mockResolvedValue(mockUserProfile);

    renderWithAuthProvider(<TestComponent />);

    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    const loginBtn = screen.getByTestId('login-btn');
    
    await act(async () => {
      fireEvent.click(loginBtn);
    });

    await waitFor(() => {
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('token', 'mock-token');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userEmail', 'test@example.com');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userName', 'Test User');
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    const userText = screen.getByTestId('user').textContent;
    const user = JSON.parse(userText);
    expect(user.name).toBe('Test User');
    expect(user.email).toBe('test@example.com');
  });

  test('handles login with profile fetch failure', async () => {
    mockApi.getUserProfile.mockRejectedValue(new Error('Profile fetch failed'));

    renderWithAuthProvider(<TestComponent />);

    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    const loginBtn = screen.getByTestId('login-btn');
    
    await act(async () => {
      fireEvent.click(loginBtn);
    });

    await waitFor(() => {
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('token', 'mock-token');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userEmail', 'test@example.com');
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    // Should fallback to provided email with default values
    const userText = screen.getByTestId('user').textContent;
    const user = JSON.parse(userText);
    expect(user.email).toBe('test@example.com');
    expect(user.level).toBe(1);
    expect(user.total_score).toBe(0);
  });

  test('handles logout', async () => {
    // First set up a logged-in state
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'mock-token';
      if (key === 'userEmail') return 'test@example.com';
      if (key === 'userName') return 'Test User';
      return null;
    });

    const mockUserProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 1,
      total_score: 0
    };
    
    mockApi.getUserProfile.mockResolvedValue(mockUserProfile);

    renderWithAuthProvider(<TestComponent />);

    // Wait for login state to be established
    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    const logoutBtn = screen.getByTestId('logout-btn');
    
    await act(async () => {
      fireEvent.click(logoutBtn);
    });

    await waitFor(() => {
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('token');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('userEmail');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('userName');
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
      expect(screen.getByTestId('user')).toHaveTextContent('null');
      expect(screen.getByTestId('avatar-seed')).toHaveTextContent('default');
    });
  });

  test('handles user profile update', async () => {
    // Set up authenticated state first
    const mockUserProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 1,
      total_score: 0
    };
    
    mockApi.getUserProfile.mockResolvedValue(mockUserProfile);
    
    const updatedProfile = {
      id: 1,
      name: 'Updated Name',
      email: 'updated@test.com'
    };
    
    mockApi.updateUserProfile.mockResolvedValue(updatedProfile);

    renderWithAuthProvider(<TestComponent />);

    // First login
    const loginBtn = screen.getByTestId('login-btn');
    await act(async () => {
      fireEvent.click(loginBtn);
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    // Then update profile
    const updateBtn = screen.getByTestId('update-profile-btn');
    
    await act(async () => {
      fireEvent.click(updateBtn);
    });

    await waitFor(() => {
      expect(mockApi.updateUserProfile).toHaveBeenCalledWith({
        name: 'Updated Name',
        email: 'updated@test.com'
      });
    });

    await waitFor(() => {
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userEmail', 'updated@test.com');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userName', 'Updated Name');
    });
  });

  test('handles profile refresh', async () => {
    // Set up authenticated state first
    const initialProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 1,
      total_score: 0
    };

    const refreshedProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 2,
      total_score: 150
    };
    
    mockApi.getUserProfile
      .mockResolvedValueOnce(initialProfile) // for login
      .mockResolvedValueOnce(refreshedProfile); // for refresh

    renderWithAuthProvider(<TestComponent />);

    // First login
    const loginBtn = screen.getByTestId('login-btn');
    await act(async () => {
      fireEvent.click(loginBtn);
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    // Then refresh profile
    const refreshBtn = screen.getByTestId('refresh-profile-btn');
    
    await act(async () => {
      fireEvent.click(refreshBtn);
    });

    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalledTimes(2);
    });

    // Check that user state was updated with new level and score
    const userText = screen.getByTestId('user').textContent;
    const user = JSON.parse(userText);
    expect(user.level).toBe(2);
    expect(user.total_score).toBe(150);
  });

  test('clears auth state when no localStorage data exists', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'invalid-token';
      // No userEmail or userName in localStorage
      return null;
    });

    mockApi.getUserProfile.mockRejectedValue(new Error('Unauthorized'));

    renderWithAuthProvider(<TestComponent />);

    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('token');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('userEmail');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('userName');
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
      expect(screen.getByTestId('user')).toHaveTextContent('null');
    });
  });

  test('generates avatar seed from email', async () => {
    const mockUserProfile = { 
      id: 1, 
      name: 'Test User', 
      email: 'test@example.com',
      level: 1,
      total_score: 0
    };
    
    mockApi.getUserProfile.mockResolvedValue(mockUserProfile);

    renderWithAuthProvider(<TestComponent />);

    const loginBtn = screen.getByTestId('login-btn');
    
    await act(async () => {
      fireEvent.click(loginBtn);
    });

    await waitFor(() => {
      const avatarSeed = screen.getByTestId('avatar-seed').textContent;
      expect(avatarSeed).not.toBe('default');
      expect(avatarSeed).not.toBe('no-avatar');
      expect(avatarSeed).toBeTruthy();
    });
  });
});