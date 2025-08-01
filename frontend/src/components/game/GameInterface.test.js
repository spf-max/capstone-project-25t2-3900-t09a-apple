import React from 'react';
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '../../contexts/AuthContext';
import api from '../../utils/api';

// Mock all complex child components with simple versions
jest.mock('./GameViewport', () => {
  return function MockGameViewport() {
    return <div data-testid="game-viewport">Mock Viewport</div>;
  };
});

jest.mock('./HotspotSystem', () => {
  return function MockHotspotSystem() {
    return <div data-testid="hotspot-system">Mock Hotspots</div>;
  };
});

jest.mock('./GameTimer', () => {
  return function MockGameTimer() {
    return <div data-testid="game-timer">Mock Timer</div>;
  };
});

jest.mock('./PersonalResults', () => {
  return function MockPersonalResults() {
    return <div data-testid="personal-results">Mock Results</div>;
  };
});

// Mock all modal components
jest.mock('../modals/MultipleChoiceModal', () => () => null);
jest.mock('../modals/TrueOrFalseModal', () => () => null);
jest.mock('../modals/InputTextModal', () => () => null);
jest.mock('../modals/ClueModal', () => () => null);
jest.mock('../modals/InteractionModal', () => () => null);

// Mock API
jest.mock('../../utils/api');
const mockApi = api;

// Import after mocking
import GameInterface from './GameInterface';

describe('GameInterface (Simplified)', () => {
  const mockSession = {
    roomCode: 'ABC123',
    studentName: 'Test Student',
    gameData: {
      title: 'Test Game',
      time_limit: 3600,
      scenes: [],
      puzzles: []
    }
  };

  const mockOnLeaveRoom = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockApi.updateRoomProgress.mockResolvedValue({});
    
    // Mock useAuth hook
    jest.spyOn(require('../../contexts/AuthContext'), 'useAuth').mockReturnValue({
      user: null,
      refreshUserProfile: jest.fn()
    });
  });

  test('renders without crashing with valid session', () => {
    expect(() => {
      render(
        <AuthProvider>
          <GameInterface session={mockSession} onLeaveRoom={mockOnLeaveRoom} />
        </AuthProvider>
      );
    }).not.toThrow();
  });

  test('renders viewport component', () => {
    render(
      <AuthProvider>
        <GameInterface session={mockSession} onLeaveRoom={mockOnLeaveRoom} />
      </AuthProvider>
    );

    // Only check for elements we know should be there
    expect(screen.getByTestId('game-viewport')).toBeInTheDocument();
  });

  test('component structure is valid', () => {
    const { container } = render(
      <AuthProvider>
        <GameInterface session={mockSession} onLeaveRoom={mockOnLeaveRoom} />
      </AuthProvider>
    );

    // Just check that something rendered
    expect(container.firstChild).toBeTruthy();
  });
});