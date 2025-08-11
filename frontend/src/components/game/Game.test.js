import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Game from './Game';
import { AuthProvider } from '../../contexts/AuthContext';
import api from '../../utils/api';

// Mock the GameInterface component
jest.mock('./GameInterface', () => {
  return function MockGameInterface({ session, onLeaveRoom }) {
    return (
      <div data-testid="game-interface">
        <div data-testid="session-data">{JSON.stringify(session)}</div>
        <button data-testid="leave-room-btn" onClick={onLeaveRoom}>
          Leave Room
        </button>
      </div>
    );
  };
});

// Mock the API
jest.mock('../../utils/api');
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

// Mock window.location
const mockLocation = {
  search: '',
  href: 'http://localhost:3000'
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

// Mock window.close
global.close = jest.fn();

// Mock console methods to avoid noise in tests
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  console.log = jest.fn();
  console.error = jest.fn();
  console.warn = jest.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

const renderWithAuth = (component, authState = {}) => {
  const defaultAuthState = {
    isAuthenticated: false,
    isLoading: false,
    user: null,
    ...authState
  };

  // Mock the useAuth hook
  const { useAuth } = require('../../contexts/AuthContext');
  jest.spyOn(require('../../contexts/AuthContext'), 'useAuth').mockReturnValue(defaultAuthState);

  return render(
    <AuthProvider>
      {component}
    </AuthProvider>
  );
};

describe('Game', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation.search = '';
    mockLocalStorage.getItem.mockReturnValue(null);
    global.close.mockClear();
  });

  test('shows loading screen initially', () => {
    renderWithAuth(<Game />, { isLoading: true });
    
    expect(screen.getByText('Getting things ready for you')).toBeInTheDocument();
  });

  test('shows error when no URL parameters provided', async () => {
    mockLocation.search = '';
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Invalid game link. Please check with your educator.')).toBeInTheDocument();
    });
  });

  test('handles dashboard preview mode correctly', async () => {
    mockLocation.search = '?room=123&name=TestStudent&preview=true';
    
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123',
      title: 'Test Game',
      scenes: [{ id: 1, scene: 'Scene 1' }],
      puzzles: [{ id: 1, question: 'Test?' }]
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith('/room/123/game-data');
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.roomCode).toBe('ABC123');
    expect(sessionData.studentName).toBe('TestStudent');
    expect(sessionData.isPreview).toBe(true);
    expect(sessionData.isDashboardPreview).toBe(true);
  });

  test('handles game editor preview mode correctly', async () => {
    mockLocation.search = '?name=TestStudent&preview=true';
    
    const mockPreviewData = {
      title: 'Preview Game',
      scenes: [{ id: 1, scene: 'Preview Scene' }]
    };
    
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'previewGameData') {
        return JSON.stringify(mockPreviewData);
      }
      return null;
    });
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.roomCode).toBe('PREVIEW');
    expect(sessionData.studentName).toBe('TestStudent');
    expect(sessionData.isPreview).toBe(true);
    expect(sessionData.gameData.title).toBe('Preview Game');
  });

  test('shows error when preview data not found', async () => {
    mockLocation.search = '?name=TestStudent&preview=true';
    mockLocalStorage.getItem.mockReturnValue(null);
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Preview data not found. Please return to the game editor.')).toBeInTheDocument();
    });
  });

  test('handles regular game mode for authenticated user', async () => {
    mockLocation.search = '?room=123&name=TestStudent';
    
    const mockUser = { id: 1, name: 'Auth User', email: 'user@test.com' };
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123',
      title: 'Test Game',
      scenes: [{ id: 1, scene: 'Scene 1' }]
    };
    
    const mockParticipation = { id: 456 };
    
    mockApi.get.mockResolvedValue(mockGameData);
    mockApi.getUserParticipation.mockResolvedValue(mockParticipation);
    
    renderWithAuth(<Game />, { 
      isAuthenticated: true, 
      user: mockUser 
    });
    
    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith('/room/123/game-data');
      expect(mockApi.getUserParticipation).toHaveBeenCalledWith(123);
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.participationId).toBe(456);
    expect(sessionData.userId).toBe(1);
    expect(sessionData.isAnonymous).toBe(false);
  });

  test('creates new participation when none exists for authenticated user', async () => {
    mockLocation.search = '?room=123&name=TestStudent';
    
    const mockUser = { id: 1, name: 'Auth User', email: 'user@test.com' };
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123',
      title: 'Test Game'
    };
    
    const mockJoinResult = { 
      participation: { id: 789 } 
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    mockApi.getUserParticipation.mockRejectedValue(new Error('Not found'));
    mockApi.joinRoomWithCode.mockResolvedValue(mockJoinResult);
    
    renderWithAuth(<Game />, { 
      isAuthenticated: true, 
      user: mockUser 
    });
    
    await waitFor(() => {
      expect(mockApi.joinRoomWithCode).toHaveBeenCalledWith('ABC123');
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.participationId).toBe(789);
  });

  test('handles regular game mode for anonymous user', async () => {
    mockLocation.search = '?room=123&name=TestStudent';
    
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123',
      title: 'Test Game'
    };
    
    const mockAnonymousSession = { 
      session_id: 'session-456' 
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    mockApi.createAnonymousSession.mockResolvedValue(mockAnonymousSession);
    
    renderWithAuth(<Game />, { 
      isAuthenticated: false, 
      user: null 
    });
    
    await waitFor(() => {
      expect(mockApi.createAnonymousSession).toHaveBeenCalledWith(123, {
        student_name: 'TestStudent',
        joined_at: expect.any(String)
      });
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.sessionId).toBe('session-456');
    expect(sessionData.isAnonymous).toBe(true);
    expect(sessionData.participationId).toBeNull();
  });

  test('handles API errors gracefully', async () => {
    mockLocation.search = '?room=123&name=TestStudent';
    
    mockApi.get.mockRejectedValue(new Error('Room not found'));
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Room not found')).toBeInTheDocument();
    });
  });

  test('handles URL decoding for student names', async () => {
    mockLocation.search = '?room=123&name=Test%20Student%20Name&preview=true';
    
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123'
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.studentName).toBe('Test Student Name');
  });

  test('handles leave game action', async () => {
    mockLocation.search = '?room=123&name=TestStudent&preview=true';
    
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123'
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    screen.getByTestId('leave-room-btn').click();
    
    expect(global.close).toHaveBeenCalled();
  });

  test('handles error screen close button', async () => {
    mockLocation.search = '';
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Close Window')).toBeInTheDocument();
    });

    screen.getByText('Close Window').click();
    
    expect(global.close).toHaveBeenCalled();
  });

  test('waits for auth loading to complete', () => {
    renderWithAuth(<Game />, { isLoading: true });
    
    expect(screen.getByText('Getting things ready for you')).toBeInTheDocument();
    expect(mockApi.get).not.toHaveBeenCalled();
  });

  test('handles missing room parameter', async () => {
    mockLocation.search = '?name=TestStudent';
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Invalid game link. Please check with your educator.')).toBeInTheDocument();
    });
  });

  test('handles missing name parameter', async () => {
    mockLocation.search = '?room=123';
    
    renderWithAuth(<Game />);
    
    await waitFor(() => {
      expect(screen.getByText('Invalid game link. Please check with your educator.')).toBeInTheDocument();
    });
  });

  test('handles failed anonymous session creation gracefully', async () => {
    mockLocation.search = '?room=123&name=TestStudent';
    
    const mockGameData = {
      room_id: 123,
      room_code: 'ABC123',
      title: 'Test Game'
    };
    
    mockApi.get.mockResolvedValue(mockGameData);
    mockApi.createAnonymousSession.mockRejectedValue(new Error('Session creation failed'));
    
    renderWithAuth(<Game />, { 
      isAuthenticated: false, 
      user: null 
    });
    
    await waitFor(() => {
      expect(screen.getByTestId('game-interface')).toBeInTheDocument();
    });

    // Should still render interface even if session creation fails
    const sessionDataElement = screen.getByTestId('session-data');
    const sessionData = JSON.parse(sessionDataElement.textContent);
    
    expect(sessionData.sessionId).toBeNull();
    expect(sessionData.isAnonymous).toBe(true);
  });
});