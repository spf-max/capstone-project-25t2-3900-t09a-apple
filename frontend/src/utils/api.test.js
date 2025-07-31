import apiClient from './api';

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

// Mock window.location
const mockLocation = {
  href: '',
  reload: jest.fn()
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

// Mock console methods to avoid noise in tests
const originalConsole = global.console;
beforeAll(() => {
  global.console = {
    ...originalConsole,
    log: jest.fn(),
    error: jest.fn()
  };
});

afterAll(() => {
  global.console = originalConsole;
});

describe('ApiClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetch.mockClear();
    localStorageMock.getItem.mockClear();
    localStorageMock.removeItem.mockClear();
    mockLocation.href = '';
    mockLocation.reload.mockClear();
  });

  describe('getAuthHeaders', () => {
    test('returns Authorization header when token exists', () => {
      localStorageMock.getItem.mockReturnValue('test-token');
      
      const headers = apiClient.getAuthHeaders();
      
      expect(headers).toEqual({ Authorization: 'Bearer test-token' });
      expect(localStorageMock.getItem).toHaveBeenCalledWith('token');
    });

    test('returns empty object when no token exists', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const headers = apiClient.getAuthHeaders();
      
      expect(headers).toEqual({});
    });
  });

  describe('request method', () => {
    test('makes successful GET request', async () => {
      const mockData = { id: 1, name: 'test' };
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve(JSON.stringify(mockData))
      });

      const result = await apiClient.request('/test');

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test', {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      expect(result).toEqual(mockData);
    });

    test('includes auth headers when token exists', async () => {
      localStorageMock.getItem.mockReturnValue('auth-token');
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });

      await apiClient.request('/test');

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test', {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer auth-token'
        }
      });
    });

    test('handles 401 unauthorized response', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 401,
        text: () => Promise.resolve('{"detail": "Unauthorized"}')
      });

      await expect(apiClient.request('/test')).rejects.toThrow('Session expired. Please log in again.');
      
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('token');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('userEmail');
      expect(mockLocation.href).toBe('/');
    });

    test('handles server error response', async () => {
      const errorData = { detail: 'Server error occurred' };
      fetch.mockResolvedValue({
        ok: false,
        status: 500,
        text: () => Promise.resolve(JSON.stringify(errorData))
      });

      await expect(apiClient.request('/test')).rejects.toThrow('Server error occurred');
    });

    test('handles invalid JSON response', async () => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('invalid json')
      });

      await expect(apiClient.request('/test')).rejects.toThrow('Invalid JSON response from server: invalid json');
    });

    test('handles empty response', async () => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('')
      });

      const result = await apiClient.request('/test');
      expect(result).toEqual({});
    });

    test('handles network error', async () => {
      const networkError = new Error('Network error');
      fetch.mockRejectedValue(networkError);

      await expect(apiClient.request('/test')).rejects.toThrow('Network error');
    });
  });

  describe('HTTP method shortcuts', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('get method calls request with GET', async () => {
      await apiClient.get('/test');
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('post method calls request with POST and data', async () => {
      const testData = { name: 'test' };
      
      await apiClient.post('/test', testData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test', {
        method: 'POST',
        body: JSON.stringify(testData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('put method calls request with PUT and data', async () => {
      const testData = { id: 1, name: 'updated' };
      
      await apiClient.put('/test/1', testData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test/1', {
        method: 'PUT',
        body: JSON.stringify(testData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('delete method calls request with DELETE', async () => {
      await apiClient.delete('/test/1');
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test/1', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });

  describe('Room API methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('fetchRooms calls correct endpoint', async () => {
      await apiClient.fetchRooms();
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms', expect.any(Object));
    });

    test('fetchRoom calls correct endpoint with room ID', async () => {
      await apiClient.fetchRoom('123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room/123/game-data', expect.any(Object));
    });

    test('createRoom calls correct endpoint with payload', async () => {
      const roomData = { name: 'Test Room' };
      await apiClient.createRoom(roomData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room', {
        method: 'POST',
        body: JSON.stringify(roomData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('updateRoom calls correct endpoint with ID and payload', async () => {
      const roomData = { name: 'Updated Room' };
      await apiClient.updateRoom('123', roomData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room/123', {
        method: 'PUT',
        body: JSON.stringify(roomData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('deleteRoom calls correct endpoint with ID', async () => {
      await apiClient.deleteRoom('123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room/123', expect.objectContaining({
        method: 'DELETE'
      }));
    });
  });

  describe('User API methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('getUserProfile calls correct endpoint', async () => {
      await apiClient.getUserProfile();
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/profile', expect.any(Object));
    });

    test('updateUserProfile calls correct endpoint with data', async () => {
      const profileData = { name: 'Updated Name' };
      await apiClient.updateUserProfile(profileData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('updateUserPassword calls correct endpoint with password data', async () => {
      const passwordData = { oldPassword: 'old', newPassword: 'new' };
      await apiClient.updateUserPassword(passwordData);
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/change-password', {
        method: 'PUT',
        body: JSON.stringify(passwordData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('forgotPassword calls correct endpoint with email', async () => {
      await apiClient.forgotPassword('test@example.com');
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/request-password-reset', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com' }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('resetPassword calls correct endpoint with token and password', async () => {
      await apiClient.resetPassword('reset-token', 'new-password');
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: 'reset-token', new_password: 'new-password' }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });

  describe('Share code methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('generateShareCode calls correct endpoint', async () => {
      await apiClient.generateShareCode('room123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms/room123/share-code', expect.objectContaining({
        method: 'POST'
      }));
    });

    test('validateRoomCode calls correct endpoint', async () => {
      await apiClient.validateRoomCode('ABC123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms/validate/ABC123', expect.any(Object));
    });

    test('joinRoomWithCode calls correct endpoint with room code', async () => {
      await apiClient.joinRoomWithCode('ABC123');
      
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ room_code: 'ABC123' }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });
});