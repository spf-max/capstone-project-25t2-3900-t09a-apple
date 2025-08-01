import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Mock CSS import
jest.mock('./GameSummary.css', () => {});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  BarChart3: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'bar-chart-icon' }),
  Users: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'users-icon' }),
  Clock: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'clock-icon' }),
  TrendingUp: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'trending-up-icon' }),
  Target: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'target-icon' }),
  ArrowLeft: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'arrow-left-icon' }),
  Loader2: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'loader-icon' }),
  AlertCircle: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'alert-circle-icon' })
}));

// Mock API
jest.mock('../../utils/api', () => ({
  getRoomSummary: jest.fn()
}));

import GameSummary from './GameSummary';
import api from '../../utils/api';

describe('GameSummary', () => {
  const mockRoom = {
    id: 123,
    title: 'Geography Quiz',
    category: 'Geography',
    level: 'Medium'
  };

  const mockSummary = {
    completed_users: 18,
    expected_participants: 25,
    completion_percentage: 72.0,
    average_success_rate: 85.5,
    average_time_spent: 480 // 8 minutes
  };

  const mockOnBack = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    api.getRoomSummary.mockResolvedValue(mockSummary);
  });

  test('renders loading state initially', () => {
    api.getRoomSummary.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    expect(screen.getByText('Loading game summary...')).toBeInTheDocument();
    expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
    expect(screen.getByText('Back to Games')).toBeInTheDocument();
  });

  test('calls onBack when back button is clicked in loading state', () => {
    api.getRoomSummary.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    const backButton = screen.getByText('Back to Games');
    fireEvent.click(backButton);
    
    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  test('renders error state when API call fails', async () => {
    api.getRoomSummary.mockRejectedValue(new Error('Network error'));
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
      expect(screen.getByText('Try Again')).toBeInTheDocument();
      expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
    });
  });

  test('handles error without message', async () => {
    api.getRoomSummary.mockRejectedValue({});
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Failed to load game summary')).toBeInTheDocument();
    });
  });

  test('retries loading when Try Again button is clicked', async () => {
    api.getRoomSummary.mockRejectedValueOnce(new Error('Network error'));
    api.getRoomSummary.mockResolvedValueOnce(mockSummary);
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Try Again'));
    
    await waitFor(() => {
      expect(screen.getByText('Geography Quiz')).toBeInTheDocument();
    });
    
    expect(api.getRoomSummary).toHaveBeenCalledTimes(2);
  });

  test('renders game summary with room information', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Game Summary')).toBeInTheDocument();
      expect(screen.getByText('Geography Quiz')).toBeInTheDocument();
      expect(screen.getByText('Geography')).toBeInTheDocument();
      expect(screen.getByText('⭐⭐Medium')).toBeInTheDocument();
    });
  });

  test('renders completion statistics correctly', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Completed Users')).toBeInTheDocument();
      expect(screen.getByText('18')).toBeInTheDocument();
      expect(screen.getByText('out of 25 expected')).toBeInTheDocument();
      
      expect(screen.getByText('Completion Rate')).toBeInTheDocument();
      expect(screen.getByText('72.0%')).toBeInTheDocument();
      
      expect(screen.getByText('Average Success Rate')).toBeInTheDocument();
      expect(screen.getByText('85.5%')).toBeInTheDocument();
      
      expect(screen.getByText('Average Time')).toBeInTheDocument();
      expect(screen.getByText('8m 0s')).toBeInTheDocument();
    });
  });

  test('renders all stat icons', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByTestId('users-icon')).toBeInTheDocument();
      expect(screen.getByTestId('target-icon')).toBeInTheDocument();
      expect(screen.getByTestId('trending-up-icon')).toBeInTheDocument();
      expect(screen.getByTestId('clock-icon')).toBeInTheDocument();
    });
  });

  test('renders progress bar with correct percentage', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      const progressBar = document.querySelector('.progress-fill');
      expect(progressBar).toHaveStyle('width: 72%');
      expect(screen.getByText('18 completed')).toBeInTheDocument();
      expect(screen.getByText('7 remaining')).toBeInTheDocument();
    });
  });

  test('shows no data message when no users completed', async () => {
    const noCompletionsSummary = {
      ...mockSummary,
      completed_users: 0,
      completion_percentage: 0
    };
    
    api.getRoomSummary.mockResolvedValue(noCompletionsSummary);
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('No Completions Yet')).toBeInTheDocument();
      expect(screen.getByText('This game hasn\'t been completed by any students yet. Share the PIN code with your students to get started!')).toBeInTheDocument();
      expect(screen.getByTestId('bar-chart-icon')).toBeInTheDocument();
    });
  });

  test('formats time correctly for different durations', async () => {
    const timeCases = [
      { seconds: 0, expected: 'N/A' },
      { seconds: 45, expected: '0m 45s' },
      { seconds: 125, expected: '2m 5s' },
      { seconds: 3661, expected: '61m 1s' }
    ];
    
    for (const { seconds, expected } of timeCases) {
      const summaryWithTime = { ...mockSummary, average_time_spent: seconds };
      api.getRoomSummary.mockResolvedValue(summaryWithTime);
      
      const { unmount } = render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
      
      await waitFor(() => {
        expect(screen.getByText(expected)).toBeInTheDocument();
      });
      
      unmount();
    }
  });

  test('applies correct completion colors based on percentage', async () => {
    const colorCases = [
      { percentage: 90, expectedColor: '#10b981' }, // green
      { percentage: 70, expectedColor: '#f59e0b' }, // yellow
      { percentage: 50, expectedColor: '#f97316' }, // orange
      { percentage: 30, expectedColor: '#ef4444' }  // red
    ];
    
    for (const { percentage, expectedColor } of colorCases) {
      const summaryWithPercentage = { 
        ...mockSummary, 
        completion_percentage: percentage 
      };
      api.getRoomSummary.mockResolvedValue(summaryWithPercentage);
      
      const { unmount } = render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
      
      await waitFor(() => {
        const completionRateValue = screen.getByText(`${percentage.toFixed(1)}%`);
        expect(completionRateValue).toHaveStyle(`color: ${expectedColor}`);
        
        const progressBar = document.querySelector('.progress-fill');
        expect(progressBar).toHaveStyle(`background-color: ${expectedColor}`);
      });
      
      unmount();
    }
  });

  test('renders different level badges correctly', async () => {
    const levelCases = [
      { level: 'Easy', expected: '⭐Easy' },
      { level: 'Medium', expected: '⭐⭐Medium' },
      { level: 'Hard', expected: '⭐⭐⭐Hard' }
    ];
    
    for (const { level, expected } of levelCases) {
      const roomWithLevel = { ...mockRoom, level };
      
      const { unmount } = render(<GameSummary room={roomWithLevel} onBack={mockOnBack} />);
      
      await waitFor(() => {
        expect(screen.getByText(expected)).toBeInTheDocument();
      });
      
      unmount();
    }
  });

  test('handles missing summary data gracefully', async () => {
    api.getRoomSummary.mockResolvedValue({});
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('0')).toBeInTheDocument(); // completed users
      expect(screen.getByText('out of 25 expected')).toBeInTheDocument(); // default expected
      expect(screen.getAllByText('0%')).toHaveLength(2); // completion percentage and success rate both show 0%
      expect(screen.getByText('N/A')).toBeInTheDocument(); // average time
    });
  });

  test('handles missing room data gracefully', async () => {
    render(<GameSummary room={null} onBack={mockOnBack} />);
    
    // Should not call API when room is null
    expect(api.getRoomSummary).not.toHaveBeenCalled();
  });

  test('handles room without id gracefully', async () => {
    const roomWithoutId = { title: 'Test Game' };
    
    render(<GameSummary room={roomWithoutId} onBack={mockOnBack} />);
    
    // Should not call API when room has no id
    expect(api.getRoomSummary).not.toHaveBeenCalled();
  });

  test('refetches data when room id changes', async () => {
    const { rerender } = render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(api.getRoomSummary).toHaveBeenCalledWith(123);
    });
    
    const newRoom = { ...mockRoom, id: 456 };
    rerender(<GameSummary room={newRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(api.getRoomSummary).toHaveBeenCalledWith(456);
    });
    
    expect(api.getRoomSummary).toHaveBeenCalledTimes(2);
  });

  test('calls onBack when back button is clicked in success state', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Geography Quiz')).toBeInTheDocument();
    });
    
    const backButton = screen.getByText('Back to Games');
    fireEvent.click(backButton);
    
    expect(mockOnBack).toHaveBeenCalledTimes(1);
  });

  test('applies category CSS class to category badge', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      const categoryBadge = screen.getByText('Geography');
      expect(categoryBadge).toHaveClass('category-badge', 'geography');
    });
  });

  test('applies level CSS class to level badge', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      const levelBadge = screen.getByText('⭐⭐Medium');
      expect(levelBadge).toHaveClass('summary-level-badge', 'medium');
    });
  });

  test('displays completion overview section', async () => {
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('Completion Overview')).toBeInTheDocument();
      expect(document.querySelector('.completion-chart')).toBeInTheDocument();
      expect(document.querySelector('.progress-bar')).toBeInTheDocument();
    });
  });

  test('handles decimal values in summary data', async () => {
    const summaryWithDecimals = {
      completed_users: 12,
      expected_participants: 30,
      completion_percentage: 40.333333,
      average_success_rate: 76.789,
      average_time_spent: 243.5
    };
    
    api.getRoomSummary.mockResolvedValue(summaryWithDecimals);
    
    render(<GameSummary room={mockRoom} onBack={mockOnBack} />);
    
    await waitFor(() => {
      expect(screen.getByText('40.3%')).toBeInTheDocument(); // completion percentage
      expect(screen.getByText('76.8%')).toBeInTheDocument(); // success rate
      expect(screen.getByText('4m 3s')).toBeInTheDocument(); // time (floor of 243.5)
    });
  });
});