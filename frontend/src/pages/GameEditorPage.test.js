import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import GameEditorPage from './GameEditorPage';

// Mock the API
jest.mock('../utils/api', () => ({
  get: jest.fn(),
  fetchRoom: jest.fn(),
  createRoom: jest.fn(),
  updateRoom: jest.fn(),
  createHotspots: jest.fn(),
  createPuzzle: jest.fn(),
  createClue: jest.fn(),
  createInteraction: jest.fn(),
}));

// Mock GameEditorInterface component
jest.mock('../components/dashboard/GameEditorInterface', () => {
  return function MockGameEditorInterface({ gameData, onBack, onComplete }) {
    return (
      <div data-testid="game-editor-interface">
        <div data-testid="game-title">{gameData?.title || 'No title'}</div>
        <button data-testid="back-button" onClick={onBack}>
          Back
        </button>
        <button 
          data-testid="complete-button" 
          onClick={() => onComplete({
            title: 'Test Game',
            isEdit: false,
            backgrounds: [],
            backgroundNames: {},
            hotspotsByBg: {}
          })}
        >
          Complete
        </button>
      </div>
    );
  };
});

// Mock window methods
Object.defineProperty(window, 'opener', {
  writable: true,
  value: {
    postMessage: jest.fn(),
    close: jest.fn()
  }
});

Object.defineProperty(window, 'close', {
  writable: true,
  value: jest.fn()
});

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('GameEditorPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset window location
    Object.defineProperty(window, 'location', {
      value: {
        search: '',
        href: '/',
        origin: 'http://localhost:3000'
      },
      writable: true
    });
  });

  test('renders error when no game data found', async () => {
    mockLocalStorage.getItem.mockReturnValue(null);

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByText('No game data found. Please start from the dashboard.')).toBeInTheDocument();
    });
  });

  test('renders error when game data is expired', async () => {
    const expiredTimestamp = Date.now() - (2 * 60 * 60 * 1000); // 2 hours ago
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({
          title: 'Test Game',
          timestamp: expiredTimestamp
        });
      }
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByText('Game data has expired. Please start from the dashboard.')).toBeInTheDocument();
    });
  });

  test('loads game data from localStorage and renders editor', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({
          title: 'Test Game',
          description: 'Test Description',
          category: 'Mystery',
          level: 'Beginner',
          timestamp: Date.now()
        });
      }
      if (key === 'token') {
        return 'mock-token';
      }
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByTestId('game-editor-interface')).toBeInTheDocument();
      expect(screen.getByTestId('game-title')).toHaveTextContent('Test Game');
    });
  });

  test('loads existing room data in edit mode', async () => {
    // Mock URL for edit mode
    Object.defineProperty(window, 'location', {
      value: {
        search: '?edit=123',
        href: '/',
        origin: 'http://localhost:3000'
      },
      writable: true
    });

    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'editingGameData') {
        return JSON.stringify({
          title: 'Edit Game',
          isEdit: true,
          roomId: 123,
          timestamp: Date.now()
        });
      }
      return null;
    });

    const api = require('../utils/api');
    api.fetchRoom.mockResolvedValue({
      scenes: [{
        background_id: 1,
        image_path: 'existing-bg.jpg',
        scene: 'Existing Scene',
        hotspots: []
      }],
      puzzles: [],
      clues: [],
      interactions: []
    });

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByTestId('game-editor-interface')).toBeInTheDocument();
      expect(api.fetchRoom).toHaveBeenCalledWith('123');
    });
  });

  test('renders Go Back button in error state', async () => {
    mockLocalStorage.getItem.mockReturnValue(null);

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByText('Go Back')).toBeInTheDocument();
    });
  });

  test('handles back navigation from editor', async () => {
    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({
          title: 'Test Game',
          timestamp: Date.now()
        });
      }
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByTestId('back-button')).toBeInTheDocument();
    });

    screen.getByTestId('back-button').click();

    await waitFor(() => {
      expect(window.opener.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'GAME_EDITOR_CLOSED',
          timestamp: expect.any(Number)
        }),
        'http://localhost:3000'
      );
    });
  });

  test('handles window without opener', async () => {
    Object.defineProperty(window, 'opener', {
      writable: true,
      value: null
    });

    mockLocalStorage.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({
          title: 'Test Game',
          timestamp: Date.now()
        });
      }
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    await waitFor(() => {
      expect(screen.getByTestId('back-button')).toBeInTheDocument();
    });

    // Should not crash when clicking back
    expect(() => {
      screen.getByTestId('back-button').click();
    }).not.toThrow();
  });
});