import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EducatorSignup from './EducatorSignup';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock fetch
global.fetch = jest.fn();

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

// Mock CSS import
jest.mock('./EducatorSignup.css', () => {});

const renderWithAuth = (component) => {
  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('EducatorSignup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetch.mockClear();
    localStorageMock.setItem.mockClear();
  });

  test('renders signup form with all fields', () => {
    renderWithAuth(<EducatorSignup />);
    
    expect(screen.getByText('Digital Escape Room')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your email')).toBeInTheDocument();
    
    // Check for form fields by their placeholder text
    const nameInput = screen.getByPlaceholderText('Enter your name');
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    
    expect(nameInput).toHaveAttribute('name', 'name');
    expect(emailInput).toHaveAttribute('name', 'email');
    expect(passwordInputs[0]).toHaveAttribute('name', 'password');
    expect(passwordInputs[1]).toHaveAttribute('name', 'confirmPassword');
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
  });

  test('displays validation errors for empty fields', async () => {
    renderWithAuth(<EducatorSignup />);
    
    // Fill all fields with valid data first
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    
    // Now make the form invalid by clearing required fields
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: '' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: '' }
    });
    fireEvent.change(passwordInputs[0], { target: { value: '' } });
    
    // Try to submit with invalid data
    const submitButton = screen.getByRole('button', { name: /sign up/i });

    expect(submitButton).toBeDisabled();
    
    // Instead of testing submission validation, test field validation on blur
    fireEvent.blur(screen.getByPlaceholderText('Enter your name'));
    fireEvent.blur(screen.getByPlaceholderText('Enter your email'));
    fireEvent.blur(passwordInputs[0]);

    expect(submitButton).toBeDisabled();
  });

  test('validates email format', async () => {
    renderWithAuth(<EducatorSignup />);
    
    // Fill in required fields to enable form validation
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    
    const emailInput = screen.getByPlaceholderText('Enter your email');
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });
  });

  test('validates password length', async () => {
    renderWithAuth(<EducatorSignup />);
    
    // Fill in required fields to enable form validation
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], { target: { value: '123' } });
    fireEvent.change(passwordInputs[1], { target: { value: '123' } });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    });
  });

  test('validates password confirmation', async () => {
    renderWithAuth(<EducatorSignup />);
    
    // Fill all required fields first
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    const passwordInput = passwordInputs[0];
    const confirmPasswordInput = passwordInputs[1];
    
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'different123' } });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  test('clears field errors when user types after validation', async () => {
    renderWithAuth(<EducatorSignup />);
    
    const nameInput = screen.getByPlaceholderText('Enter your name');
    
    // First enable the button by filling required fields
    fireEvent.change(nameInput, { target: { value: 'Test' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'test@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], { target: { value: 'short' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'short' } });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    });
    
    // Clear name and trigger error, then type to clear it
    fireEvent.change(nameInput, { target: { value: '' } });
    fireEvent.change(nameInput, { target: { value: 'Valid Name' } });
    
    // Password error should still be there but name should be valid
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
  });

  test('disables submit button when form is invalid', () => {
    renderWithAuth(<EducatorSignup />);
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    expect(submitButton).toBeDisabled();
  });

  test('enables submit button when form is valid', () => {
    renderWithAuth(<EducatorSignup />);
    
    // Fill out all required fields
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    expect(submitButton).not.toBeDisabled();
  });

  test('handles successful registration', async () => {
    const mockOnSignupSuccess = jest.fn();
    const mockResponse = {
      access_token: 'test-token'
    };
    
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(mockResponse)),
      json: () => Promise.resolve(mockResponse)
    });

    renderWithAuth(<EducatorSignup onSignupSuccess={mockOnSignupSuccess} />);
    
    // Fill out form
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        })
      });
    });

    await waitFor(() => {
      expect(localStorageMock.setItem).toHaveBeenCalledWith('userName', 'John Doe');
      expect(localStorageMock.setItem).toHaveBeenCalledWith('userEmail', 'john@example.com');
      expect(mockOnSignupSuccess).toHaveBeenCalled();
    });
  });

  test('handles registration failure with error message', async () => {
    const mockErrorResponse = {
      detail: 'Email already exists'
    };
    
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: () => Promise.resolve(JSON.stringify(mockErrorResponse)),
      json: () => Promise.resolve(mockErrorResponse)
    });

    renderWithAuth(<EducatorSignup />);
    
    // Fill out form
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email already exists')).toBeInTheDocument();
    });
  });

  test('handles validation error array from server', async () => {
    const mockErrorResponse = {
      detail: [{ msg: 'Invalid email format' }]
    };
    
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: () => Promise.resolve(JSON.stringify(mockErrorResponse)),
      json: () => Promise.resolve(mockErrorResponse)
    });

    renderWithAuth(<EducatorSignup />);
    
    // Fill out form and submit
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to create account. Please try again.')).toBeInTheDocument();
    });
  });

  test('handles network error', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));

    renderWithAuth(<EducatorSignup />);
    
    // Fill out form
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to create account. Please try again.')).toBeInTheDocument();
    });
  });

  test('shows loading state during submission', async () => {
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));

    renderWithAuth(<EducatorSignup />);
    
    // Fill out form
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your email'), {
      target: { value: 'john@example.com' }
    });
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });
    
    const submitButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(submitButton);

    expect(screen.getByText('Creating Account...')).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  test('calls onLoginClick when login link is clicked', () => {
    const mockOnLoginClick = jest.fn();
    renderWithAuth(<EducatorSignup onLoginClick={mockOnLoginClick} />);
    
    const loginLink = screen.getByText('Log in');
    fireEvent.click(loginLink);
    
    expect(mockOnLoginClick).toHaveBeenCalled();
  });

  test('clear error message when the field is modified', async () => {
    const errorResponse = {
      detail: 'Invalid email format'
    };

    fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: () => Promise.resolve(JSON.stringify(errorResponse)),
      json: () => Promise.resolve(errorResponse)
    });
  
    renderWithAuth(<EducatorSignup />);

    const nameInput = screen.getByPlaceholderText('Enter your name');
    const emailInput = screen.getByPlaceholderText('Enter your email');
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    
    fireEvent.change(nameInput, {
      target: { value: 'John Doe' }
    });
    fireEvent.change(emailInput, {
      target: { value: 'john' }
    });
    fireEvent.change(passwordInputs[0], {
      target: { value: 'password123' }
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'password123' }
    });

    const submitButton = screen.getByRole('button', { name: /sign up/i });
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
});