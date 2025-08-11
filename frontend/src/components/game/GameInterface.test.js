import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import GameInterface from './GameInterface';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';

// set fake timers
jest.useFakeTimers();

// mock css
jest.mock('./GameInterface.css', () => ({}));

// mock AuthContext
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// mock api
jest.mock('../../utils/api');

// mock lucide-react
jest.mock('lucide-react', () => ({
  LogOut: () => 'LogOut', X: () => 'X', Eye: () => 'Eye', Lightbulb: () => 'Lightbulb', Maximize: () => 'Maximize'
}));

jest.mock('./VisualFeedback', () => {
  const React = require('react');

  const ParticleEffect = () => <div data-testid="particle-effect" />;
  const RippleEffect = () => <div data-testid="ripple-effect" />;
  const FloatingText = () => <div data-testid="floating-text" />;
  const HoverGlow = ({ children }) => <>{children}</>; 
  const VisualFeedback = () => <div data-testid="visual-feedback" />;

  return {
    __esModule: true,
    default: VisualFeedback,
    ParticleEffect,
    RippleEffect,
    FloatingText,
    HoverGlow,
  };
});

// mock hotspotSystem
jest.mock('./HotspotSystem', () => {
  const React = require('react');
  return ({ onHotspotClick, hotspots } = {}) => (
    <div data-testid="hotspot-system">
      {hotspots && hotspots.map(h => (
        <button key={h.id} data-testid={h.id} onClick={() => onHotspotClick(h)}>
          {h.tooltip}
        </button>
      ))}
    </div>
  );
});

// mock navigation transition
jest.mock('./NavigationTransition', () => {
  const React = require('react');

  const SceneTransition = ({ children }) => <div data-testid="scene-transition">{children}</div>;
  const LoadingTransition = ({ children, isLoading }) => (
    <div data-testid="loading-transition" className={isLoading ? 'loading' : 'loaded'}>
      {children}
    </div>
  );

  const NavigationTransition = ({ children }) => <div data-testid="nav-transition">{children}</div>;

  return {
    __esModule: true,
    default: NavigationTransition,
    SceneTransition,
    LoadingTransition,
  };
});

// mock GameTimer
jest.mock('./GameTimer', () => {
  const React = require('react');
  return ({ onTimeUp, onWarning } = {}) => (
    <div data-testid="game-timer">
      <button onClick={onTimeUp}>Time Up</button>
      <button onClick={() => onWarning('Test Warning', 'warning')}>Trigger Warning</button>
    </div>
  );
});

// mock TimeWaring
jest.mock('./TimerWarning', () => {
  const React = require('react');
  return ({ message, onClose } = {}) => <div data-testid="timer-warning">{message}<button onClick={onClose}>Close Warning</button></div>;
});

// mock modals
jest.mock('../modals/MultipleChoiceModal', () => {
  const React = require('react');
  return ({ show, onSubmit, onHide, puzzle } = {}) =>
    show ? (
      <div data-testid="mc-modal">
        <button onClick={() => onSubmit({ isCorrect: true, puzzle })}>Submit Correct</button>
        <button onClick={() => onSubmit({ isCorrect: false, puzzle })}>Submit Incorrect</button>
        <button onClick={onHide}>Close MultipleChoiceModal</button>
      </div>
    ) : null;
});

jest.mock('../modals/TrueOrFalseModal', () => {
  const React = require('react');
  return ({ show, onSubmit, onHide, puzzle } = {}) =>
    show ? (
      <div data-testid="tof-modal">
        <button onClick={() => onSubmit({ isCorrect: true, puzzle })}>Submit True</button>
        <button onClick={onHide}>Close TrueOrFalseModal</button>
      </div>
    ) : null;
});

jest.mock('../modals/InputTextModal', () => {
  const React = require('react');
  return ({ show, onSubmit, onHide, puzzle } = {}) =>
    show ? (
      <div data-testid="ti-modal">
        <button onClick={() => onSubmit({ isCorrect: true, puzzle })}>Submit Text</button>
        <button onClick={onHide}>Close TextInputModal</button>
      </div>
    ) : null;
});

jest.mock('../modals/ClueModal', () => {
  const React = require('react');
  return ({ show, onHide } = {}) =>
    show ? (
      <div data-testid="clue-modal">
        <button onClick={onHide}>Close Clue</button>
      </div>
    ) : null;
});

jest.mock('../modals/InteractionModal', () => {
  const React = require('react');
  return ({ show, onHide } = {}) =>
    show ? (
      <div data-testid="interaction-modal">
        <button onClick={onHide}>Close Interaction</button>
      </div>
    ) : null;
});

jest.mock('./PersonalResults', () => {
  const React = require('react');
  return ({ onClose } = {}) => <div data-testid="personal-results"><button onClick={onClose}>Close Results</button></div>;
});

global.window.close = jest.fn();

describe('GameInterface', () => {
  let mockAuthContext;
  let mockSession;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockAuthContext = {
      user: { id: 1, name: 'player' },
      refreshUserProfile: jest.fn(),
    };
    useAuth.mockReturnValue(mockAuthContext);
    
    mockSession = {
      studentName: 'player123',
      roomCode: '1234',
      gameData: {
        time_limit: 30,
        scenes: [{
          background_id: 101,
          scene: 'lab1',
          image_path: 'lab1.png',
          hotspots: [{ id: 'h1', type: 'navigation', target_room_id: 102, x:10, y:10, width:5, height:5 }],
        }, {
          background_id: 102,
          scene: 'lab2',
          image_path: 'lab2.png',
          hotspots: [
            { id: 'h2', type: 'puzzle', puzzle_id: 201, x:20, y:20, width:5, height:5 },
            { id: 'h3', type: 'escape', required_puzzles: 1, escape_message: 'You escaped!', x:30, y:30, width:5, height:5 }
          ],
        }],
        puzzles: [{ id: 201, type: 'multiple_choice', question: '2+2?', options: ['3', '4'], answer: '4' }],
        interactions: [],
        clues: [],
      },
      participationId: 'p123',
    };
  });

  test('display default scene if session data is missing', () => {
    render(<GameInterface session={{ gameData: {} }} />);
    expect(screen.getByText('Laboratory Entrance')).toBeInTheDocument();
  });

  test('display initial scene successfully', () => {
    render(<GameInterface session={mockSession} />);
    expect(screen.getByText('lab1')).toBeInTheDocument();
    expect(screen.getByTestId('hotspot-system')).toBeInTheDocument();
  });

  test('handle clicking scene navigation', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<GameInterface session={mockSession} />);
    
    expect(screen.getByText('lab1')).toBeInTheDocument();
    await user.click(screen.getByTestId('hotspot_101_0'));
    act(() => { jest.advanceTimersByTime(1000); });
    
    await waitFor(() => {
      expect(screen.getByText('lab2')).toBeInTheDocument();
    });
  });

  describe('Puzzle Logic', () => {
    test('open puzzle modal successfully', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<GameInterface session={mockSession} />);

      await user.click(screen.getByTestId('hotspot_101_0'));
      act(() => { jest.advanceTimersByTime(1000); });

      await user.click(await screen.findByTestId('hotspot_102_0'));
      
      expect(await screen.findByTestId('mc-modal')).toBeInTheDocument();
    });

    test('submit correct puzzle answer', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={mockSession} />);
        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });

        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Correct' }));

        await waitFor(() => {
            const progress = screen.getByText(/Progress: 100%/i);
            expect(progress).toBeInTheDocument();
        });
    });

    test('submit incorrect puzzle answer', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={mockSession} />);
        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });

        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Incorrect' }));

        const progress = screen.getByText(/Progress: 0%/i);
        expect(progress).toBeInTheDocument();
    });
  });

  describe('Escape Logic', () => {
    test('handle escape conditions are not met', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<GameInterface session={mockSession} />);
      await user.click(screen.getByTestId('hotspot_101_0'));
      act(() => { jest.advanceTimersByTime(1000); });

      await user.click(await screen.findByTestId('hotspot_102_1'));
      
      expect(await screen.findByText('🚪 Exit Locked')).toBeInTheDocument();
    });

    test('handle successful escape', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        api.updateRoomProgress.mockResolvedValue({ success: true });
        render(<GameInterface session={mockSession} />);

        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });
        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Correct' }));

        await user.click(await screen.findByTestId('hotspot_102_1'));

        expect(await screen.findByText(/Laboratory Escape Successful!/i)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /exit laboratory/i }));

        await waitFor(() => {
            expect(api.updateRoomProgress).toHaveBeenCalled();
            expect(mockAuthContext.refreshUserProfile).toHaveBeenCalled();
            expect(window.close).toHaveBeenCalled();
        });
    });
    
    test('handle opening result modal', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        api.updateRoomProgress.mockResolvedValue({ success: true });
        render(<GameInterface session={mockSession} />);

        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });
        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Correct' }));
        await user.click(await screen.findByTestId('hotspot_102_1'));

        await user.click(await screen.findByRole('button', { name: /view results/i }));

        await waitFor(() => expect(api.updateRoomProgress).toHaveBeenCalled());
        expect(await screen.findByTestId('personal-results')).toBeInTheDocument();
    });
  });

  describe('Handle game data saving', () => {
    test('handle data saving for anonymous users', async () => {
        api.updateAnonymousSessionProgress.mockResolvedValue({ success: true });
        const anonymousSession = { ...mockSession, isAnonymous: true, sessionId: 'anon123', participationId: null };
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={anonymousSession} />);

        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });
        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Correct' }));
        await user.click(await screen.findByTestId('hotspot_102_1'));

        await user.click(await screen.findByRole('button', { name: /exit laboratory/i }));

        await waitFor(() => {
            expect(api.updateAnonymousSessionProgress).toHaveBeenCalledWith('anon123', expect.any(Object));
        });
    });

    test('handle authenticated user with no participationId', async () => {
        api.joinRoomWithCode.mockResolvedValue({ success: true });
        api.updateRoomProgress.mockResolvedValue({ success: true });
        const noParticipationSession = { ...mockSession, participationId: null, gameData: {...mockSession.gameData, room_code: 'JOINME'} };
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={noParticipationSession} />);

        await user.click(screen.getByTestId('hotspot_101_0'));
        act(() => { jest.advanceTimersByTime(1000); });
        await user.click(await screen.findByTestId('hotspot_102_0'));
        await user.click(await screen.findByRole('button', { name: 'Submit Correct' }));
        await user.click(await screen.findByTestId('hotspot_102_1'));
        await user.click(await screen.findByRole('button', { name: /exit laboratory/i }));

        await waitFor(() => {
            expect(api.joinRoomWithCode).toHaveBeenCalledWith('JOINME');
            expect(api.updateRoomProgress).toHaveBeenCalled();
        });
    });
  });

  describe('Timer and Warnings', () => {
    test('shows time up modal when timer finishes', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={mockSession} />);

        await user.click(screen.getByRole('button', { name: 'Time Up'}));
        
        expect(await screen.findByText("⏰ Time's Up!")).toBeInTheDocument();
    });

    test('display and close timer warnings', async () => {
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        render(<GameInterface session={mockSession} />);

        await user.click(screen.getByRole('button', { name: 'Trigger Warning'}));
        
        const warning = await screen.findByTestId('timer-warning');
        expect(warning).toHaveTextContent('Test Warning');

        await user.click(screen.getByRole('button', { name: 'Close Warning' }));
        expect(screen.queryByTestId('timer-warning')).not.toBeInTheDocument();
    });
  });

  test('handle window.close when leave is confirmed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<GameInterface session={mockSession} />);

    const [leaveGameButton] = await screen.findAllByRole('button', { name: /leave game/i });
    await user.click(leaveGameButton);

    const allButtons = await screen.findAllByRole('button');
    const confirmButton = allButtons[allButtons.length - 1];
    await user.click(confirmButton);
  
    expect(window.close).toHaveBeenCalledTimes(1);
  });

  test('handle MultipleChoiceModal closed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const sessionData = {
      ...mockSession,
      gameData: {
        ...mockSession.gameData,
        scenes: [{
          background_id: 1, scene: 's1', image_path: 'a.png',
          hotspots: [{ id: '123', type: 'puzzle', puzzle_id: 201, x:0,y:0,width:1,height:1 }]
        }],
        puzzles: [{ id: 201, type: 'multiple_choice', question: 'Q-MC', options: ['x'], answer: 'x' }],
        clues: [], interactions: []
      }
    };

    render(<GameInterface session={sessionData} />);
    await user.click(screen.getByTestId('hotspot_1_0'));
    expect(await screen.findByTestId('mc-modal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close MultipleChoiceModal/i }));
    expect(screen.queryByTestId('mc-modal')).not.toBeInTheDocument();
  });

  test('handle TrueOrFalseModal closed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const sessionData = {
      ...mockSession,
      gameData: {
        ...mockSession.gameData,
        scenes: [{
          background_id: 1, scene: 's1', image_path: 'a.png',
          hotspots: [{ id: '321', type: 'puzzle', puzzle_id: 301, x:0,y:0,width:1,height:1 }]
        }],
        puzzles: [{ id: 301, type: 'true_false', question: 'Q-TOF' }],
        clues: [], interactions: []
      }
    };

    render(<GameInterface session={sessionData} />);
    await user.click(screen.getByTestId('hotspot_1_0'));
    expect(await screen.findByTestId('tof-modal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close TrueOrFalseModal/i }));
    expect(screen.queryByTestId('tof-modal')).not.toBeInTheDocument();
  });

  test('handle TextInputModal closed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const sessionData = {
      ...mockSession,
      gameData: {
        ...mockSession.gameData,
        scenes: [{
          background_id: 1, scene: 's1', image_path: 'a.png',
          hotspots: [{ id: '748', type: 'puzzle', puzzle_id: 401, x:0,y:0,width:1,height:1 }]
        }],
        puzzles: [{ id: 401, type: 'text', question: 'Q-TI' }],
        clues: [], interactions: []
      }
    };

    render(<GameInterface session={sessionData} />);
    await user.click(screen.getByTestId('hotspot_1_0'));
    expect(await screen.findByTestId('ti-modal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close TextInputModal/i }));
    expect(screen.queryByTestId('ti-modal')).not.toBeInTheDocument();
  });

  test('handle ClueModal closed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const sessionClue = {
      ...mockSession,
      gameData: {
        ...mockSession.gameData,
        scenes: [{
          background_id: 1, scene: 's1', image_path: 'a.png',
          hotspots: [{ id: '778', type: 'clue', clue_id: 501, x:0,y:0,width:1,height:1 }]
        }],
        clues: [{ id: 501, clue_text: 'clue123' }],
        puzzles: [], interactions: []
      }
    };

    render(<GameInterface session={sessionClue} />);
    await user.click(screen.getByTestId('hotspot_1_0'));
    expect(await screen.findByTestId('clue-modal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close clue/i }));
    expect(screen.queryByTestId('clue-modal')).not.toBeInTheDocument();
  });

  test('handle InteractionModal closed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const sessionData = {
      ...mockSession,
      gameData: {
        ...mockSession.gameData,
        scenes: [{
          background_id: 1, scene: 's1', image_path: 'a.png',
          hotspots: [{ id: '654', type: 'interactive', interaction_id: 701, x:0,y:0,width:1,height:1 }]
        }],
        interactions: [{ id: 701, title: 'Interact', interaction_text: 'Hi' }],
        puzzles: [], clues: []
      }
    };

    render(<GameInterface session={sessionData} />);
    await user.click(screen.getByTestId('hotspot_1_0'));
    expect(await screen.findByTestId('interaction-modal')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close interaction/i }));
    expect(screen.queryByTestId('interaction-modal')).not.toBeInTheDocument();
  });
});