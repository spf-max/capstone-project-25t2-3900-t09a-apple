import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EducatorLogin from './EducatorLogin';
import { AuthProvider } from '../../contexts/AuthContext';
import api from '../../utils/api';

// Mock fetch
jest.mock('../../utils/api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

const renderWithAuth = (component) => {
  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('EducatorLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
    api.post.mockRejectedValueOnce({
      response: { status: 401, data: { detail: 'Invalid credentials' } },
    });

    renderWithAuth(<EducatorLogin />);

    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'fake@email.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••••••'), {
      target: { value: '12345678' },
    });

    fireEvent.click(screen.getByRole('button', { name: /log in/i }));
    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();

    expect(api.post).toHaveBeenCalledWith('/login', {
      email: 'fake@email.com',
      password: '12345678',
    });
  });

  test('successful login', async () => {
    const successResponse = {
      access_token: 'mock_token_123',
      user: { name: 'player', email: '123@email.com' },
    };

    const onLoginSuccess = jest.fn();
    const mockLogin = jest.fn();

    // mock useAuth.login
    const useAuth = jest.spyOn(require('../../contexts/AuthContext'), 'useAuth');
    useAuth.mockReturnValue({ login: mockLogin });

    api.post.mockResolvedValueOnce(successResponse);

    const setItem = jest.spyOn(Storage.prototype, 'setItem');

    renderWithAuth(<EducatorLogin onLoginSuccess={onLoginSuccess} />);

    fireEvent.change(screen.getByPlaceholderText('Enter your email'), { target: { value: '123@email.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('mock_token_123', '123@email.com');
    });

    expect(setItem).toHaveBeenCalledWith('userName', 'player');
    expect(onLoginSuccess).toHaveBeenCalled();

    expect(api.post).toHaveBeenCalledWith('/login', {
      email: '123@email.com',
      password: '12345678',
    });
  });

  test('handles network error', async () => {
    api.post.mockRejectedValueOnce(new Error('Network error'));

    const mockLogin = jest.fn();
    const useAuth = jest.spyOn(require('../../contexts/AuthContext'), 'useAuth');
    useAuth.mockReturnValue({ login: mockLogin });

    renderWithAuth(<EducatorLogin />);

    fireEvent.change(screen.getByPlaceholderText('Enter your email'), { target: { value: '123@email.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: '12345678' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByText('Server error. Please try again')).toBeInTheDocument();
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