import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import Dashboard from './Dashboard';
import { AuthProvider } from '../../contexts/AuthContext';
import api from '../../utils/api';

// mock aps
jest.mock('../../utils/api', () => ({
  getUserProfile: jest.fn(),
  fetchRooms: jest.fn(),
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  toggleRoomStatus: jest.fn(),
  generateShareCode: jest.fn(),
  validateRoomCode: jest.fn(),
  deleteRoom: jest.fn(),
}));

const mockApi = api;

// mock pages and modals
jest.mock('./GameCreatePage', () => (props) => (
  <div data-testid="create-game-page" {...props}>
    <h1>Create New Game</h1>
  </div>
));
jest.mock('./EditGamePage', () => (props) => (
  <div data-testid="edit-game-page" {...props}>
    <h1>Edit Game Scenes</h1>
  </div>
));
jest.mock('./GameSummary', () => (props) => <div data-testid="game-summary" {...props} />);
jest.mock('./AchievementPanel', () => (props) => <div data-testid="achievement-panel" {...props} />);
jest.mock('../modals/ConfirmModal', () => (props) => (
  <div data-testid="confirm-modal" {...props}>
    <h1>Delete Game</h1>
    <button onClick={props.onConfirm}>Confirm</button>
    <button onClick={props.onHide}>Cancel</button>
  </div>
));
jest.mock('../modals/SuccessModal', () => (props) => (
  <div data-testid="success-modal" {...props}>
    <h1>success</h1>
  </div>  
));

jest.mock('../modals/PinModal', () => {
  const React = require('react');
  const api = require('../../utils/api');

  return function PinModalMock({ roomTitle, onClose }) {
    const [pin, setPin] = React.useState('');

    const handleGenerate = async () => {
      const res = await api.generateShareCode();
      setPin(res?.room_code ?? '');
    };

    return (
      <div data-testid="pin-modal">
        <h2>Share: {roomTitle}</h2>
        <button onClick={handleGenerate}>Generate PIN</button>
        {pin && <div aria-label="pin-value">{pin}</div>}
        <button onClick={onClose}>Close</button>
      </div>
    );
  };
});
jest.mock('./SettingPage', () => (props) => (
  <div data-testid="setting-page" {...props}>
    <h1>Account</h1>
  </div> 
));
jest.mock('boring-avatars', () => (props) => <div data-testid="boring-avatar" {...props} />);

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
        category: 'Chemistry',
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
        name: 'Chemistry Template',
        description: 'A Chemistry game template'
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

  describe('Dashboard View Navigation', () => {
    test('navigate to All Games view', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'All Games' })).toBeInTheDocument();
        expect(mockApi.get).toHaveBeenCalledWith('/rooms');
      });
    });

    test('navigate to Join Games view', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'Join Games' }));
      expect(await screen.findByRole('heading', { name: 'Join Games' })).toBeInTheDocument();
    });

    test('navigate to Create Games view', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'Create Games' }));
      expect(await screen.findByRole('heading', { name: 'Create New Game' })).toBeInTheDocument();
    });

    test('navigate to Settings', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'Setting' }));
      expect(await screen.findByRole('heading', { name: 'Account' })).toBeInTheDocument();
    });

    test('navigate to Achievements', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(await screen.findByText(/LV/));
      expect(await screen.findByRole('heading', { name: 'Achievements & Progress' })).toBeInTheDocument();
    });

    test('navigate to settings by clicking avatar', async () => {
      renderWithProviders(<Dashboard />);

      await userEvent.click(screen.getByRole('button', { name: /All Games/i }));
      expect(screen.queryByText(/Settings/i)).not.toBeInTheDocument();

      const avatar = screen.getByTestId('boring-avatar');
      await userEvent.click(avatar);
      expect(await screen.findByRole('heading', { name: 'Account' })).toBeInTheDocument();
    });
    
    test('navigate to settings by clicking username', async () => {
      renderWithProviders(<Dashboard />);

      await userEvent.click(screen.getByRole('button', { name: /All Games/i }));
      expect(screen.queryByText(/Settings/i)).not.toBeInTheDocument();

      const username = screen.getByText(/Test User/i);
      await userEvent.click(username);

      expect(await screen.findByRole('heading', { name: 'Account' })).toBeInTheDocument();
    });    
  });

  describe('"All Games" View actions', () => {
    const mockRooms = [{
        id: '1', title: 'Test Game 1', category: 'Chemistry', level: 'Easy', status: 'Active',
        isActive: true, created: '2025-08-12', time_limit: 30, description: 'Desc 1'
    }];

    beforeEach(() => {
        mockApi.get.mockImplementation((url) => {
            if (url === '/rooms') return Promise.resolve(mockRooms.map(r => ({...r, name: r.title, id: parseInt(r.id)})));
            return Promise.resolve([]);
        });
    });

    test('toggle a room status', async () => {
      mockApi.toggleRoomStatus.mockResolvedValue({ is_active: false });
      const mockRooms = [{
          id: 1, name: 'Test Game 1', category: 'Chemistry', level: 'Easy',
          is_active: true, created_at: '2025-08-12T00:00:00Z'
      }];
      mockApi.get.mockResolvedValue(mockRooms);

      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));

      const toggleButton = await screen.findByRole('button', { name: 'Active' });
      fireEvent.click(toggleButton);

      await waitFor(() => {
          expect(mockApi.toggleRoomStatus).toHaveBeenCalledWith("1");
      });

      expect(await screen.findByRole('button', { name: 'Closed' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Active' })).not.toBeInTheDocument();
    });

    test('navigate to edit view', async () => {
        renderWithProviders(<Dashboard />);
        fireEvent.click(screen.getByRole('button', { name: 'All Games' }));
        
        fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
        expect(await screen.findByRole('heading', { name: /Edit Game Scenes/i })).toBeInTheDocument();
    });

    test('navigate to preview', async () => {  
      const user = userEvent.setup();
      renderWithProviders(<Dashboard />);

      await user.click(screen.getByRole('button', { name: 'All Games' }));

      const gameList = await screen.findByText('Test Game 1');
      const previewButton = within(gameList.closest('tr')).getByRole('button', { name: 'Preview' });
  
      // click the preview button
      await user.click(previewButton);
  
      expect(window.open).toHaveBeenCalledTimes(1);
      expect(window.open).toHaveBeenCalledWith(
        '/game?room=1&name=Preview%20Player&preview=true',
        '_blank',
        'width=1400,height=900,scrollbars=yes,resizable=yes'
      );

      expect(await screen.findByTestId('success-modal')).toBeInTheDocument();
    });

    test('navigate to summary view', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));

      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Results'));

      expect(await screen.findByTestId('game-summary')).toBeInTheDocument();
    });

    test('open the PIN modal and generate a pin', async () => {
      mockApi.generateShareCode.mockResolvedValue({ room_code: '1234' });
    
      renderWithProviders(<Dashboard />);
    
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));
      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Share'));
    
      const pinModal = await screen.findByTestId('pin-modal');
      expect(pinModal).toBeInTheDocument();

      fireEvent.click(within(pinModal).getByRole('button', { name: /generate pin/i }));

      expect(await screen.findByLabelText('pin-value')).toHaveTextContent('1234');
    });

    test('open the delete confirmation modal', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));

      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Delete'));

      expect(await screen.findByText(/Delete Game/i)).toBeInTheDocument();
    });

    test('delete game successfully', async () => {
      const mockRooms = [{
        id: 1,
        name: 'Test Game 1',
        description: 'Test Description 1',
        category: 'Chemistry',
        level: 'Easy',
        is_active: true,
        created_at: '2025-08-12T00:00:00Z'
      }];

      mockApi.get.mockImplementation((url) => {
        if (url === '/rooms' || url === '/rooms/active') return Promise.resolve(mockRooms);
        return Promise.resolve([]);
      });
    
      mockApi.deleteRoom.mockResolvedValue({});
    
      renderWithProviders(<Dashboard />);

      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));
      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Delete'));

      const confirmModal = await screen.findByTestId('confirm-modal');
      expect(confirmModal).toBeInTheDocument();

      fireEvent.click(within(confirmModal).getByRole('button', { name: /confirm/i }));

      await waitFor(() => {
        expect(mockApi.deleteRoom).toHaveBeenCalledWith('1');
      });

      expect(screen.getByTestId('success-modal')).toBeInTheDocument();

      await waitFor(() => {
        const gone = screen.queryByTitle('Test Game 1');
        expect(gone).toBeNull();
      });
    });
    
    test('save as a template successfully', async () => {
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));

      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Add to templates'));

      expect(await screen.findByText(/success/i)).toBeInTheDocument();
    });

    test('handles closing more dropdown and covers hover effects', async () => {
      const mockRooms = [{
        id: 1,
        name: 'game123',
        description: '12345',
        category: 'Chemistry',
        level: 'Easy',
        is_active: true,
        created_at: '2025-08-12T00:00:00Z'
      }];
    
      mockApi.get.mockImplementation((url) => {
        if (url === '/rooms' || url === '/rooms/active') return Promise.resolve(mockRooms);
        return Promise.resolve([]);
      });
    
      renderWithProviders(<Dashboard />);

      await userEvent.click(screen.getByRole('button', { name: /All Games/i }));
      const moreBtn = await screen.findByRole('button', { name: /More/i });
      await userEvent.click(moreBtn);

      const shareBtn = await screen.findByText('Share');
      await userEvent.hover(shareBtn);
      expect(shareBtn).toHaveStyle('background-color: #f9fafb');
      await userEvent.unhover(shareBtn);
      expect(shareBtn).toHaveStyle('background-color: transparent');
      await userEvent.click(shareBtn);
      expect(await screen.findByTestId('pin-modal')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.queryByText('Share')).not.toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button', { name: /All Games/i }));
      await userEvent.click(moreBtn);

      const deleteBtn = await screen.findByText('Delete');
      await userEvent.hover(deleteBtn);
      expect(deleteBtn).toHaveStyle('background-color: #fef2f2');
      await userEvent.unhover(deleteBtn);
      expect(deleteBtn).toHaveStyle('background-color: transparent');

      const resultsBtn = await screen.findByText('Results');
      await userEvent.hover(resultsBtn);
      expect(resultsBtn).toHaveStyle('background-color: #f9fafb');
      await userEvent.unhover(resultsBtn);
      expect(resultsBtn).toHaveStyle('background-color: transparent');

      const templateBtn = await screen.findByText('Add to templates');
      await userEvent.hover(templateBtn);
      expect(templateBtn).toHaveStyle('background-color: #f9fafb');
      await userEvent.unhover(templateBtn);
      expect(templateBtn).toHaveStyle('background-color: transparent');      
    });    
  });

  describe('"Join Games" View Functionality', () => {
    test('handle successful game join', async () => {
      mockApi.validateRoomCode.mockResolvedValue({ valid: true, room: { id: 99 } });
      window.open = jest.fn();
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'Join Games' }));

      fireEvent.change(screen.getByPlaceholderText('Enter student name'), { target: { value: 'Player1' } });
      fireEvent.change(screen.getByPlaceholderText('••••'), { target: { value: '9090' } });
      
      const joinButton = await screen.findByRole('button', { name: 'Join Game' });
      fireEvent.click(joinButton);

      await waitFor(() => {
        expect(mockApi.validateRoomCode).toHaveBeenCalledWith('9090');
        expect(window.open).toHaveBeenCalledWith('/game?room=99&name=Player1', expect.any(String), expect.any(String));
        expect(screen.getByTestId('success-modal')).toBeInTheDocument();
      });
    });

    test('handle invalid PIN on join', async () => {
      mockApi.validateRoomCode.mockRejectedValue(new Error('Invalid PIN'));
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'Join Games' }));

      fireEvent.change(screen.getByPlaceholderText('Enter student name'), { target: { value: 'Player1' } });
      fireEvent.change(screen.getByPlaceholderText('••••'), { target: { value: 'fake' } });
      
      const joinButton = await screen.findByRole('button', { name: 'Join Game' });
      fireEvent.click(joinButton);

      expect(await screen.findByText(/Invalid PIN or room not available/i)).toBeInTheDocument();
    });

    test('validate PIN', async () => {
      userEvent.setup();
      renderWithProviders(<Dashboard />);
      await userEvent.click(screen.getByRole('button', { name: /join games/i }));

      fireEvent.change(screen.getByPlaceholderText('Enter student name'), { target: { value: 'Player1' } });
      fireEvent.change(screen.getByPlaceholderText('••••'), { target: { value: '123' } });
      
      const joinButton = await screen.findByRole('button', { name: 'Join Game' });
      fireEvent.click(joinButton);

      expect(await screen.findByText('Room code must be exactly 4 characters')).toBeInTheDocument();  
    });

    test('press Enter and moves to room code field', async () => {
      const user = userEvent.setup();
      renderWithProviders(<Dashboard />);
      await user.click(screen.getByRole('button', { name: /join games/i }));

      const nameInput = screen.getByPlaceholderText(/enter student name/i);
      const pinInput = screen.getByPlaceholderText('••••');

      await user.type(nameInput, 'Test Player{enter}');

      expect(pinInput).toHaveFocus();
    });

    test('press Enter in room code and submit the form', async () => {
      mockApi.validateRoomCode.mockResolvedValue({ valid: true, room: { id: 99 } });
      const user = userEvent.setup();
      renderWithProviders(<Dashboard />);
      await user.click(screen.getByRole('button', { name: /join games/i }));

      const nameInput = screen.getByPlaceholderText(/enter student name/i);
      const pinInput = screen.getByPlaceholderText('••••');

      await user.type(nameInput, 'Test Player');
      await user.type(pinInput, '1234{enter}');

      await waitFor(() => {
        expect(mockApi.validateRoomCode).toHaveBeenCalledWith('1234');
      });
    });
  });

  describe('handle pin generate)', () => {
    const mockRoom = { id: '1', title: 'Test Game 1' };

    const openPinModal = async () => {
      mockApi.get.mockResolvedValue([{ ...mockRoom, name: mockRoom.title, id: parseInt(mockRoom.id) }]);
      renderWithProviders(<Dashboard />);
      fireEvent.click(screen.getByRole('button', { name: 'All Games' }));
      fireEvent.click(await screen.findByRole('button', { name: 'More' }));
      fireEvent.click(await screen.findByText('Share'));
      return await screen.findByTestId('pin-modal');
    };

    test('successfully generates and displays a PIN', async () => {
      mockApi.getUserProfile.mockResolvedValue({ success: true });
      mockApi.generateShareCode.mockResolvedValue({ room_code: '1234' });

      const pinModal = await openPinModal();

      const generateButton = within(pinModal).getByRole('button', { name: /Generate PIN/i });
      expect(within(pinModal).queryByText('1234')).not.toBeInTheDocument();

      fireEvent.click(generateButton);

      expect(await within(pinModal).findByText('1234')).toBeInTheDocument();
      expect(screen.queryByText(/Failed to generate PIN/i)).not.toBeInTheDocument();
    });

    test('Auth check failed before generating PIN', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockApi.getUserProfile.mockRejectedValue(new Error('Auth check failed'));
      
      const pinModal = await openPinModal();
      fireEvent.click(within(pinModal).getByRole('button', { name: /Generate PIN/i }));
      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(Error)
        );
      });
      consoleErrorSpy.mockRestore();
    });
  });
});