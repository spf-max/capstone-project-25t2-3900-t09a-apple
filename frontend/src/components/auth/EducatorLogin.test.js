import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EducatorLogin from './EducatorLogin';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock fetch
global.fetch = jest.fn();

const renderWithAuth = (component) => {
  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('EducatorLogin', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  test('renders login form', () => {
    renderWithAuth(<EducatorLogin />);
    
    expect(screen.getByText('Digital Escape Room')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••••••')).toBeInTheDocument();
  });

  test('navigates to signup', () => {
    const mockOnSignupClick = jest.fn();
    renderWithAuth(<EducatorLogin onSignupClick={mockOnSignupClick} />);
    
    const signupLink = screen.getByText('Sign up');
    fireEvent.click(signupLink);
    
    expect(mockOnSignupClick).toHaveBeenCalled();
  });

  test('handling invalid email format', async () => {
    renderWithAuth(<EducatorLogin />);

    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');

    fireEvent.change(emailInput, {
      target: { value: '123' }
    });
    fireEvent.change(passwordInput, {
      target: { value: '12345678' }
    });

    const submitButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(submitButton);
  
    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });
  });

  test('clear error message when the field is modified', async () => {
    renderWithAuth(<EducatorLogin />);

    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');

    fireEvent.change(emailInput, {
      target: { value: '123' }
    });
    fireEvent.change(passwordInput, {
      target: { value: '12345678' }
    });

    const submitButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(submitButton);
  
    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });

    fireEvent.change(emailInput, {
      target: { value: 'new@email.com' }
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Invalid email format')).not.toBeInTheDocument();
    });
  });

  test('log in using an unregistered email address', async () => {
    const errorResponse = {
      detail: 'Invalid credentials'
    };
  
    fetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve(errorResponse)
    });
  
    renderWithAuth(<EducatorLogin />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');
  
    fireEvent.change(emailInput, {
      target: { value: 'fake@email.com' }
    });
    fireEvent.change(passwordInput, {
      target: { value: '12345678' }
    });
  
    const submitButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(submitButton);
  
    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  
    expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'fake@email.com',
        password: '12345678'
      })
    });
  });

  test('successful login', async () => {
    const successResponse = {
      access_token: 'mock_token_123',
      user: {
        name: 'player',
        email: '123@email.com'
      }
    };
  
    const onLoginSuccess = jest.fn();
    const mockLogin = jest.fn();
  
    const useAuth = jest.spyOn(require('../../contexts/AuthContext'), 'useAuth');
    useAuth.mockReturnValue({
      login: mockLogin
    });
  
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(successResponse)
    });
  
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
  
    renderWithAuth(<EducatorLogin onLoginSuccess={onLoginSuccess} />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');
  
    fireEvent.change(emailInput, {
      target: { value: '123@email.com' }
    });
    fireEvent.change(passwordInput, {
      target: { value: '12345678' }
    });
  
    const submitButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(submitButton);
  
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('mock_token_123', '123@email.com');
    });
  
    expect(setItem).toHaveBeenCalledWith('userName', 'player');
    expect(onLoginSuccess).toHaveBeenCalledWith();
    expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: '123@email.com',
        password: '12345678'
      })
    });
  });

  test('handles network error', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));

    const mockLogin = jest.fn();
    const useAuth = jest.spyOn(require('../../contexts/AuthContext'), 'useAuth');
    useAuth.mockReturnValue({
      login: mockLogin
    });

    renderWithAuth(<EducatorLogin />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');
  
    fireEvent.change(emailInput, {
      target: { value: '123@email.com' }
    });
    fireEvent.change(passwordInput, {
      target: { value: '12345678' }
    });
    
    const submitButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Server error. Please try again')).toBeInTheDocument();
    });
  });

  test('navigates to reset when forgot password is clicked', () => {
    const mockLogin = jest.fn();
    const useAuth = jest.spyOn(require('../../contexts/AuthContext'), 'useAuth');
    useAuth.mockReturnValue({
      login: mockLogin
    });

    const forgotPasswordClick = jest.fn();
  
    renderWithAuth(<EducatorLogin onForgotPasswordClick={forgotPasswordClick} />);
  
    const forgotButton = screen.getByRole('button', { name: /Forgot password\?/i });
    fireEvent.click(forgotButton);
  
    expect(forgotPasswordClick).toHaveBeenCalledTimes(1);
  });
  
});