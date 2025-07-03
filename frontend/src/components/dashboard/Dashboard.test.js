import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from './Dashboard';
import { AuthProvider } from '../../contexts/AuthContext';

const mockLogout = jest.fn();
jest.mock('../../contexts/AuthContext', () => ({
  ...jest.requireActual('../../contexts/AuthContext'),
  useAuth: () => ({
    logout: mockLogout,
    user: { email: 'test@example.com' }
  })
}));

describe('Dashboard', () => {
  beforeEach(() => {
    mockLogout.mockClear();
  });

  test('renders dashboard with user info and navigation menu', () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );
    
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
    expect(screen.getByText('LV 1')).toBeInTheDocument();
    expect(screen.getByText('Game List')).toBeInTheDocument();
    expect(screen.getByText('Create Games')).toBeInTheDocument();
    expect(screen.getByText('Join Games')).toBeInTheDocument();
    expect(screen.getByText('Setting')).toBeInTheDocument();
    expect(screen.getByText('Logout')).toBeInTheDocument();
  });


});