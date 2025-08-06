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

    test('handle error with message', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 400,
        text: () => Promise.resolve(JSON.stringify({ message: 'Bad request' }))
      });
    
      await expect(apiClient.request('/test')).rejects.toThrow('Bad request');
    });
    
    test('handle error with error field', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 500,
        text: () => Promise.resolve(JSON.stringify({ error: 'fail' }))
      });
    
      await expect(apiClient.request('/test')).rejects.toThrow('fail');
    });

    test('handle error without message', async () => {
      fetch.mockResolvedValue({
        ok: false,
        status: 403,
        text: () => Promise.resolve(JSON.stringify({}))
      });
    
      await expect(apiClient.request('/test')).rejects.toThrow('Server error: 403');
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

    test('patch method calls request with PATCH', async () => {
      await apiClient.patch('/test/1');

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/test/1', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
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

    test('toggle room status', async () => {
      await apiClient.toggleRoomStatus('123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room/123/status', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });
    });

    test('Get room summary successfully', async () => {
      await apiClient.getRoomSummary('123');
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms/123/summary', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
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

  describe('Hotspots API methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('Create puzzle type hotspot successfully', async () => {
      const puzzleData = {
        question: 'How many days are there in a week?',
        answer: '7',
        type: 'text'
      }

      await apiClient.createPuzzle(puzzleData);
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/puzzles', {
        method: 'POST',
        body: JSON.stringify(puzzleData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Create clue type hotspot successfully', async () => {
      const clueData = {
        clue_text: 'This is a clue',
        unlock_time: 2
      }

      await apiClient.createClue(clueData);
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/clues', {
        method: 'POST',
        body: JSON.stringify(clueData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Create interaction type hotspot successfully', async () => {
      const interactionData = {
        title: 'interaction',
        interaction_text: 'This is an interaction'
      }

      await apiClient.createInteraction(interactionData);
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/interactions', {
        method: 'POST',
        body: JSON.stringify(interactionData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Get puzzle data by hotspot ID', async () => {
      await apiClient.getPuzzleByHotspot('123');

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/hotspots/123/puzzle', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Create several hotspots successfully', async () => {
      const hotspotsData = [
        { x: 10, y: 20, width: 8, height: 8 },
        { x: 20, y: 30, width: 9, height: 9 }
      ];
    
      await apiClient.createHotspots(hotspotsData);
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/hotspots/batch', {
        method: 'POST',
        body: JSON.stringify(hotspotsData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Update hotspots successfully', async () => {
      const hotspotId = 'abc';
      const hotspotData = { x: 10, y: 20, width: 8, height: 8 };
    
      await apiClient.updateHotspot(hotspotId, hotspotData);
    
      expect(fetch).toHaveBeenCalledWith(`http://localhost:8000/api/hotspots/${hotspotId}`, {
        method: 'PUT',
        body: JSON.stringify(hotspotData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('Delete hotspot successfully', async () => {
      const hotspotId = 'abc';
    
      await apiClient.deleteHotspot(hotspotId);
    
      expect(fetch).toHaveBeenCalledWith(`http://localhost:8000/api/hotspots/${hotspotId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });

  describe('Achievement system API methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('get user Achievements successfully', async () => {
      await apiClient.getUserAchievements();
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/achievements', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('get user game result with userId and participationId', async () => {
      await apiClient.getGameResult('123', '456');
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/123/game-result/456', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('update room progress', async () => {
      const data = { is_finished: 1 };
      await apiClient.updateRoomProgress('123', data);
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/room-participation/123/progress', {
        method: 'PUT',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
    
    test('get user participation with roomId', async () => {
      await apiClient.getUserParticipation('123');
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/participation/123', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('create anonymous session', async () => {
      const data = { puzzles_solved: 3 };
      await apiClient.createAnonymousSession('123', data);
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/rooms/123/anonymous-session', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('get anonymous game results with sessionId', async () => {
      await apiClient.getAnonymousGameResults('123');
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/anonymous-sessions/123/results', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('update anonymous session progress successfully', async () => {
      const data = { puzzles_solved: 3 };
      await apiClient.updateAnonymousSessionProgress('123', data);
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/anonymous-sessions/123/progress', {
        method: 'PUT',
        body: JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    test('award achievement test', async () => {
      await apiClient.awardAchievement('123', '456');
    
      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/users/123/award-achievement/456', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });

  describe('Template system API methods', () => {
    beforeEach(() => {
      fetch.mockResolvedValue({
        ok: true,
        status: 200,
        text: () => Promise.resolve('{}')
      });
    });

    test('saveAsTemplate calls correct endpoint with POST and template data', async () => {
      const templateData = {
        name: 'template',
        description: '123',
        time_limit: 30,
        backgrounds: [],
        hotspots: [],
        puzzles: [],
        clues: [],
        interactions: []
      };

      await apiClient.saveAsTemplate(templateData);

      expect(fetch).toHaveBeenCalledWith('http://localhost:8000/api/game-templates', {
        method: 'POST',
        body: JSON.stringify(templateData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });
  });
});