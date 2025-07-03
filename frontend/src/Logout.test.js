import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from './contexts/AuthContext';
import Dashboard from './components/dashboard/Dashboard';

const mockLocalStorage = {
  removeItem: jest.fn(),
  getItem: jest.fn(() => 'mock-token'),
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true,
});

Object.defineProperty(window, 'location', {
  value: {
    reload: jest.fn(),
  },
  writable: true,
});

const renderDashboard = () => {
  return render(
    <AuthProvider>
      <Dashboard />
    </AuthProvider>
  );
};

describe('Logout tests', () => {
  test('logout button exists', () => {
    renderDashboard();

    const logoutButton = screen.getByText(/logout/i);
    expect(logoutButton).toBeInTheDocument();
  });

  test('clicking logout clears data', () => {
    renderDashboard();

    const logoutButton = screen.getByText(/logout/i);
    fireEvent.click(logoutButton);

    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('token');
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('userEmail');
  });

  test('clicking logout reloads page', () => {
    renderDashboard();

    const logoutButton = screen.getByText(/logout/i);
    fireEvent.click(logoutButton);

    expect(window.location.reload).toHaveBeenCalled();
  });
});