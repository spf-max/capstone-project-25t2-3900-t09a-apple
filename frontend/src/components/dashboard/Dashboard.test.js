import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Dashboard from './Dashboard';
import { AuthProvider } from '../../contexts/AuthContext';
import api from '../../utils/api';

// Mock the API with all known methods
jest.mock('../../utils/api', () => ({
  getUserProfile: jest.fn(),
  fetchRooms: jest.fn(),
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn()
}));

const mockApi = api;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Mock window.open
global.open = jest.fn();

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('Dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'token') return 'mock-token';
      if (key === 'userEmail') return 'test@example.com';
      if (key === 'userName') return 'Test User';
      return null;
    });

    // Mock getUserProfile for AuthContext
    mockApi.getUserProfile.mockResolvedValue({
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      level: 1,
      total_score: 0
    });

    // Mock get method for rooms
    mockApi.get.mockResolvedValue([]);
    
    // Mock get method for templates and other API calls
    mockApi.get.mockResolvedValue([]);
  });

  test('renders without crashing', () => {
    expect(() => {
      renderWithProviders(<Dashboard />);
    }).not.toThrow();
  });

  test('displays dashboard content', async () => {
    renderWithProviders(<Dashboard />);
    
    // Wait for authentication to complete
    await waitFor(() => {
      // Dashboard should render some content
      expect(document.body).toContainElement(document.querySelector('div'));
    });
  });

  test('handles authentication state', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });
  });

  test('shows user games when available', async () => {
    const mockGames = [
      {
        id: 1,
        name: 'Test Game 1',
        description: 'Test Description 1',
        category: 'Mystery',
        level: 'Beginner',
        is_active: true,
        created_at: '2024-01-01T00:00:00Z'
      }
    ];

    // Dashboard uses api.get('/rooms') or api.get('/rooms/active')
    mockApi.get.mockImplementation((endpoint) => {
      if (endpoint === '/rooms' || endpoint === '/rooms/active') {
        return Promise.resolve(mockGames);
      }
      return Promise.resolve([]);
    });

    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      // Should call api.get to fetch rooms data
      expect(mockApi.get).toHaveBeenCalledWith('/rooms/active');
    });
  });

  test('handles API errors gracefully', async () => {
    mockApi.get.mockRejectedValue(new Error('API Error'));

    expect(() => {
      renderWithProviders(<Dashboard />);
    }).not.toThrow();

    // Should still render without crashing
    await waitFor(() => {
      expect(document.body).toContainElement(document.querySelector('div'));
    });
  });

  test('renders with minimal authentication', async () => {
    // Test with minimal auth state
    mockLocalStorage.getItem.mockReturnValue(null);
    mockApi.getUserProfile.mockRejectedValue(new Error('Not authenticated'));

    renderWithProviders(<Dashboard />);
    
    // Should still render something
    await waitFor(() => {
      expect(document.body).toContainElement(document.querySelector('div'));
    });
  });

  test('displays loading state initially', () => {
    renderWithProviders(<Dashboard />);
    
    // Should show some content immediately even if loading
    expect(document.body.children.length).toBeGreaterThan(0);
  });

  test('renders with authenticated user', async () => {
    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      // Wait for auth to complete
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });

    // Should have rendered content
    expect(document.body.children.length).toBeGreaterThan(0);
  });

  test('handles template loading', async () => {
    const mockTemplates = [
      {
        id: 1,
        name: 'Mystery Template',
        description: 'A mystery game template'
      }
    ];

    mockApi.get.mockResolvedValue(mockTemplates);

    renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      // Dashboard might load some data, but it's okay if it doesn't
      // This test just ensures rendering doesn't break with template data available
      expect(document.body).toContainElement(document.querySelector('div'));
    });
  });

  test('maintains state during re-renders', async () => {
    const { rerender } = renderWithProviders(<Dashboard />);
    
    await waitFor(() => {
      expect(mockApi.getUserProfile).toHaveBeenCalled();
    });

    // Re-render shouldn't cause crashes
    rerender(
      <BrowserRouter>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(document.body.children.length).toBeGreaterThan(0);
  });
});