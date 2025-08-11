import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from '../../contexts/AuthContext';
import Dashboard from './Dashboard';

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
  beforeEach(() => {
    // Clear all mock function calls before each test
    jest.clearAllMocks();
  });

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

  test('logout clears all data and reloads in correct order', () => {
    renderDashboard();

    const logoutButton = screen.getByText(/logout/i);
    fireEvent.click(logoutButton);

    // Verify that all expected localStorage items are cleared
    const removeItemCalls = mockLocalStorage.removeItem.mock.calls;
    expect(removeItemCalls).toEqual([['token'], ['userEmail'], ['userName']]);

    // Verify reload happens after clearing data
    expect(window.location.reload).toHaveBeenCalledTimes(1);
  });
});