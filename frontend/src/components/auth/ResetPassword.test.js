import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ResetPassword from './ResetPassword';

// Mock fetch
global.fetch = jest.fn();

// Mock CSS import
jest.mock('./ResetPassword.css', () => {});

describe('ResetPassword', () => {
  const mockToken = 'test-reset-token';

  beforeEach(() => {
    jest.clearAllMocks();
    fetch.mockClear();
  });

  test('renders reset password form', () => {
    render(<ResetPassword token={mockToken} />);
    
    expect(screen.getByText('Set New Password')).toBeInTheDocument();
    expect(screen.getByText('Your new password must be different from previous used passwords.')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter new password')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Confirm new password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /← back to login/i })).toBeInTheDocument();
  });

  test('validates empty password fields when form is attempted to submit', async () => {
    render(<ResetPassword token={mockToken} />);
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    
    // Initially button should be disabled
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('disabled');
  });

  test('validates password length', async () => {
    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    // Enter short password in both fields to enable button
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: '123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters long')).toBeInTheDocument();
    });
  });

  test('validates password confirmation match', async () => {
    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'different123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  test('clears field errors when user types', async () => {
    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    // Enter short password to trigger validation error
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: '123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters long')).toBeInTheDocument();
    });
    
    // Type longer password to clear error
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    expect(screen.queryByText('Password must be at least 8 characters long')).not.toBeInTheDocument();
  });

  test('disables submit button when fields are empty', () => {
    render(<ResetPassword token={mockToken} />);
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('disabled');
  });

  test('enables submit button when both fields are filled', () => {
    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'password123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    expect(submitButton).not.toBeDisabled();
    expect(submitButton).toHaveClass('active');
  });

  test('handles successful password reset', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ message: 'Password reset successful' })),
      json: () => Promise.resolve({ message: 'Password reset successful' })
    });

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: mockToken,
          new_password: 'newpassword123'
        })
      });
    });

    // Should show success state
    await waitFor(() => {
      expect(screen.getByText('Password Reset Successful')).toBeInTheDocument();
      expect(screen.getByText('Your password has been successfully reset.')).toBeInTheDocument();
      expect(screen.getByText('You can now log in with your new password.')).toBeInTheDocument();
    });
  });

  test('handles password reset failure', async () => {
    const mockErrorResponse = {
      detail: 'Invalid or expired token'
    };
    
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: () => Promise.resolve(JSON.stringify(mockErrorResponse)),
      json: () => Promise.resolve(mockErrorResponse)
    });

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid or expired token')).toBeInTheDocument();
    });
  });

  test('handles network error', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  test('shows loading state during submission', async () => {
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    expect(screen.getByText('Resetting...')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  test('calls onBackToLogin when back button is clicked', () => {
    const mockOnBackToLogin = jest.fn();
    render(<ResetPassword token={mockToken} onBackToLogin={mockOnBackToLogin} />);
    
    const backButton = screen.getByRole('button', { name: /← back to login/i });
    fireEvent.click(backButton);
    
    expect(mockOnBackToLogin).toHaveBeenCalled();
  });

  test('calls onBackToLogin when back button is clicked in success state', async () => {
    const mockOnBackToLogin = jest.fn();
    
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ message: 'Password reset successful' })),
      json: () => Promise.resolve({ message: 'Password reset successful' })
    });

    render(<ResetPassword token={mockToken} onBackToLogin={mockOnBackToLogin} />);
    
    // Submit form to get to success state
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    // Wait for success state
    await waitFor(() => {
      expect(screen.getByText('Password Reset Successful')).toBeInTheDocument();
    });

    // Click back button in success state
    const backButton = screen.getByRole('button', { name: /back to login/i });
    fireEvent.click(backButton);
    
    expect(mockOnBackToLogin).toHaveBeenCalled();
  });

  test('handles server error response without detail field', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: () => Promise.resolve(JSON.stringify({})),
      json: () => Promise.resolve({})
    });

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Server error: 500')).toBeInTheDocument();
    });
  });

  test('renders success state with success icon', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ message: 'Password reset successful' })),
      json: () => Promise.resolve({ message: 'Password reset successful' })
    });

    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Password Reset Successful')).toBeInTheDocument();
      
      // Check for success icon (SVG)
      const successIcon = document.querySelector('svg');
      expect(successIcon).toBeInTheDocument();
      expect(successIcon).toHaveAttribute('width', '60');
      expect(successIcon).toHaveAttribute('height', '60');
    });
  });

  test('clears errors when valid form is submitted', async () => {
    render(<ResetPassword token={mockToken} />);
    
    const passwordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    // Enter short password to trigger validation error
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: '123' } });
    
    const submitButton = screen.getByRole('button', { name: /reset password/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters long')).toBeInTheDocument();
    });

    // Fill valid form
    fireEvent.change(passwordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'newpassword123' } });

    // Mock slow response
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));
    
    fireEvent.click(submitButton);

    // Errors should be cleared on submit
    expect(screen.queryByText('Password must be at least 8 characters long')).not.toBeInTheDocument();
  });
});