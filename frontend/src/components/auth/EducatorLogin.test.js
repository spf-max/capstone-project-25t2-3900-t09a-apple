import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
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

});