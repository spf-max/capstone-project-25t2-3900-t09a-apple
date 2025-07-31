import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ForgotPassword from './ForgotPassword';

// Mock fetch
global.fetch = jest.fn();

// Mock CSS import
jest.mock('./ForgotPassword.css', () => {});

describe('ForgotPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetch.mockClear();
  });

  test('renders forgot password form', () => {
    render(<ForgotPassword />);
    
    expect(screen.getByText('Forgot Password?')).toBeInTheDocument();
    expect(screen.getByText('No worries, we\'ll send you reset instructions.')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back to login/i })).toBeInTheDocument();
  });

  test('validates empty email when form is submitted', async () => {
    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    
    // Initially button should be disabled
    expect(submitButton).toBeDisabled();
    
    // Enter email to enable button, then clear it
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    expect(submitButton).not.toBeDisabled();
    
    fireEvent.change(emailInput, { target: { value: '' } });
    expect(submitButton).toBeDisabled();
  });

  test('validates invalid email format', async () => {
    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });
  });

  test('clears error when user types in email field', async () => {
    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    
    // Enter invalid email to trigger error
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });
    
    // Type in field to clear error
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    expect(screen.queryByText('Invalid email format')).not.toBeInTheDocument();
  });

  test('disables submit button when email is empty', () => {
    render(<ForgotPassword />);
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('disabled');
  });

  test('enables submit button when valid email is entered', () => {
    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    expect(submitButton).not.toBeDisabled();
    expect(submitButton).toHaveClass('active');
  });

  test('handles successful password reset request', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ message: 'Reset email sent' })
    });

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/request-password-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: 'test@example.com' })
      });
    });

    // Should show success state
    await waitFor(() => {
      expect(screen.getByText('Check your email')).toBeInTheDocument();
      expect(screen.getByText('We\'ve sent a password reset link to')).toBeInTheDocument();
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
      expect(screen.getByText('Please check your email inbox and follow the instructions to reset your password.')).toBeInTheDocument();
    });
  });

  test('handles password reset request failure', async () => {
    const mockErrorResponse = {
      detail: 'Email not found'
    };
    
    fetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve(mockErrorResponse)
    });

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email not found')).toBeInTheDocument();
    });
  });

  test('handles network error', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Server error. Please try again later.')).toBeInTheDocument();
    });
  });

  test('shows loading state during submission', async () => {
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    expect(screen.getByText('Sending...')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  test('calls onBackToLogin when back button is clicked', () => {
    const mockOnBackToLogin = jest.fn();
    render(<ForgotPassword onBackToLogin={mockOnBackToLogin} />);
    
    const backButton = screen.getByRole('button', { name: /← back to login/i });
    fireEvent.click(backButton);
    
    expect(mockOnBackToLogin).toHaveBeenCalled();
  });

  test('calls onBackToLogin when back button is clicked in success state', async () => {
    const mockOnBackToLogin = jest.fn();
    
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ message: 'Reset email sent' })
    });

    render(<ForgotPassword onBackToLogin={mockOnBackToLogin} />);
    
    // Submit form to get to success state
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    // Wait for success state
    await waitFor(() => {
      expect(screen.getByText('Check your email')).toBeInTheDocument();
    });

    // Click back button in success state
    const backButton = screen.getByRole('button', { name: /back to login/i });
    fireEvent.click(backButton);
    
    expect(mockOnBackToLogin).toHaveBeenCalled();
  });

  test('handles server error response without detail field', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({})
    });

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to send reset email')).toBeInTheDocument();
    });
  });

  test('renders success state with correct email and success icon', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ message: 'Reset email sent' })
    });

    render(<ForgotPassword />);
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Check your email')).toBeInTheDocument();
      expect(screen.getByText('user@example.com')).toBeInTheDocument();
      
      // Check for success icon (SVG)
      const successIcon = document.querySelector('svg');
      expect(successIcon).toBeInTheDocument();
      expect(successIcon).toHaveAttribute('width', '60');
      expect(successIcon).toHaveAttribute('height', '60');
    });
  });
});