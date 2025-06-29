import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('throws error when used outside AuthProvider', () => {
    const { result } = renderHook(() => {
      try {
        return useAuth();
      } catch (e) {
        return e.message;
      }
    });

    expect(result.current).toBe('useAuth must be used within an AuthProvider');
  });

  test('initializes with unauthenticated state', async () => {
    localStorageMock.getItem.mockReturnValue(null);

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBe(null);
  });

  test('initializes with authenticated state from localStorage', async () => {
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'token') return 'test-token';
      if (key === 'userEmail') return 'test@example.com';
      return null;
    });

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(result.current.user).toEqual({ email: 'test@example.com' });
  });

  test('login function sets authentication state', async () => {
    localStorageMock.getItem.mockReturnValue(null);

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.login('new-token', 'user@example.com');
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith('token', 'new-token');
    expect(localStorageMock.setItem).toHaveBeenCalledWith('userEmail', 'user@example.com');
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual({ email: 'user@example.com' });
  });


  test('getAuthHeader returns correct headers based on authentication state', async () => {
    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
    
    // Test authenticated state
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'token') return 'test-token';
      return null;
    });
    
    const { result: authenticatedResult } = renderHook(() => useAuth(), { wrapper });
    
    await waitFor(() => {
      expect(authenticatedResult.current.isAuthenticated).toBe(true);
    });
    
    const authenticatedHeaders = authenticatedResult.current.getAuthHeader();
    expect(authenticatedHeaders).toEqual({ Authorization: 'Bearer test-token' });
    
    // Test unauthenticated state
    localStorageMock.getItem.mockReturnValue(null);
    
    const { result: unauthenticatedResult } = renderHook(() => useAuth(), { wrapper });
    
    await waitFor(() => {
      expect(unauthenticatedResult.current.isLoading).toBe(false);
    });
    
    const unauthenticatedHeaders = unauthenticatedResult.current.getAuthHeader();
    expect(unauthenticatedHeaders).toEqual({});
  });
});