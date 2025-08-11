import { render, screen, waitFor, act } from '@testing-library/react';

// Mock CSS import
jest.mock('./AchievementPanel.css', () => {});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Trophy: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'trophy-icon' }),
  Star: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'star-icon' }),
  Target: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'target-icon' }),
  Zap: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'zap-icon' }),
  Award: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'award-icon' }),
  TrendingUp: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'trending-up-icon' }),
  CheckCircle: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'check-circle-icon' }),
  Repeat: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'repeat-icon' })
}));

// Mock API
jest.mock('../../utils/api', () => ({
  getUserAchievements: jest.fn()
}));

// Mock AuthContext
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    refreshUserProfile: jest.fn()
  })
}));

import AchievementPanel from './AchievementPanel';
import api from '../../utils/api';

describe('AchievementPanel', () => {
  const mockUser = {
    id: 1,
    username: 'testuser',
    total_score: 2500,
    level: 3
  };

  const mockAchievementsData = {
    achievements: [
      {
        id: 1,
        title: 'First Steps',
        description: 'Complete your first puzzle',
        rarity: 'common',
        icon: 'Trophy',
        earned: true
      },
      {
        id: 2,
        title: 'Speed Runner',
        description: 'Complete 5 puzzles in under 30 seconds each',
        rarity: 'rare',
        icon: 'Zap',
        earned: true
      },
      {
        id: 3,
        title: 'Master Solver',
        description: 'Complete 100 puzzles',
        rarity: 'legendary',
        icon: 'Award',
        earned: false
      }
    ],
    level_progress: {
      currentLevel: 3,
      currentXP: 500,
      nextLevelXP: 3000,
      progressPercentage: 16.67
    }
  };

  beforeEach(() => {
    jest.clearAllMocks();
    api.getUserAchievements.mockResolvedValue(mockAchievementsData);
  });

  test('renders panel header correctly', () => {
    render(<AchievementPanel user={mockUser} />);
    
    expect(screen.getByText('Achievements & Progress')).toBeInTheDocument();
    expect(screen.getByTestId('trophy-icon')).toBeInTheDocument();
  });

  test('displays loading state initially', () => {
    render(<AchievementPanel user={mockUser} />);
    
    expect(screen.getByText('Loading achievements...')).toBeInTheDocument();
    expect(screen.queryByText('First Steps')).not.toBeInTheDocument();
  });

  test('displays user level and XP correctly', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Level 3')).toBeInTheDocument();
      expect(screen.getByText('2500 XP')).toBeInTheDocument();
      expect(screen.getByTestId('star-icon')).toBeInTheDocument();
    });
  });

  test('displays level progress bar with correct percentage', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      const progressFill = document.querySelector('.progress-fill');
      expect(progressFill).toHaveStyle('width: 16.67%');
      expect(screen.getByText('500 / 3000 XP')).toBeInTheDocument();
      expect(screen.getByText('Next Level')).toBeInTheDocument();
    });
  });

  test('renders achievements correctly after loading', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.queryByText('Loading achievements...')).not.toBeInTheDocument();
      
      // Check earned achievements
      expect(screen.getByText('First Steps')).toBeInTheDocument();
      expect(screen.getByText('Complete your first puzzle')).toBeInTheDocument();
      expect(screen.getByText('Speed Runner')).toBeInTheDocument();
      
      // Check locked achievement
      expect(screen.getByText('Master Solver')).toBeInTheDocument();
      expect(screen.getByText('Complete 100 puzzles')).toBeInTheDocument();
    });
  });

  test('applies correct styling for earned achievements', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      const earnedCard = screen.getByText('First Steps').closest('.achievement-card');
      expect(earnedCard).toHaveClass('earned');
      expect(earnedCard).not.toHaveClass('locked');
      
      // Should have earned badge
      const earnedBadge = earnedCard.querySelector('.earned-badge');
      expect(earnedBadge).toBeInTheDocument();
    });
  });

  test('applies correct styling for locked achievements', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      const lockedCard = screen.getByText('Master Solver').closest('.achievement-card');
      expect(lockedCard).toHaveClass('locked');
      expect(lockedCard).not.toHaveClass('earned');
      
      // Should not have earned badge
      const earnedBadge = lockedCard.querySelector('.earned-badge');
      expect(earnedBadge).not.toBeInTheDocument();
    });
  });

  test('displays correct rarity colors and labels', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Common')).toBeInTheDocument();
      expect(screen.getByText('Rare')).toBeInTheDocument();
      expect(screen.getByText('Legendary')).toBeInTheDocument();
    });
  });

  test('maps icons correctly', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      // Check that different icons are rendered (multiple trophy icons exist - header and achievements)
      expect(screen.getAllByTestId('trophy-icon')).toHaveLength(2); // Header + First Steps achievement
      expect(screen.getByTestId('zap-icon')).toBeInTheDocument(); // From Speed Runner
      expect(screen.getAllByTestId('award-icon')).toHaveLength(3); // Master Solver + 2 earned badges
    });
  });

  test('handles API error gracefully', async () => {
    api.getUserAchievements.mockRejectedValue(new Error('API Error'));
    
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.queryByText('Loading achievements...')).not.toBeInTheDocument();
      // Should show empty achievements grid
      const achievementsGrid = document.querySelector('.achievements-grid');
      expect(achievementsGrid).toBeInTheDocument();
      expect(achievementsGrid.children).toHaveLength(0);
    });
  });

  test('uses fallback level progress on API error', async () => {
    api.getUserAchievements.mockRejectedValue(new Error('API Error'));
    
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Level 3')).toBeInTheDocument(); // From user.level
      expect(screen.getByText('0 / 1000 XP')).toBeInTheDocument(); // Fallback values
    });
  });

  test('handles user without total_score', async () => {
    const userWithoutScore = { ...mockUser, total_score: undefined };
    
    render(<AchievementPanel user={userWithoutScore} />);
    
    await waitFor(() => {
      expect(screen.getByText('0 XP')).toBeInTheDocument();
    });
  });

  test('fetches achievements when user changes', async () => {
    const { rerender } = render(<AchievementPanel user={null} />);
    
    expect(api.getUserAchievements).not.toHaveBeenCalled();
    
    rerender(<AchievementPanel user={mockUser} />);
    
    expect(api.getUserAchievements).toHaveBeenCalledTimes(1);
  });

  test('handles visibility change event', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    // Wait for initial load
    await waitFor(() => {
      expect(api.getUserAchievements).toHaveBeenCalledTimes(1);
    });
    
    // Simulate page becoming visible
    Object.defineProperty(document, 'hidden', {
      writable: true,
      value: false
    });
    
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    
    expect(api.getUserAchievements).toHaveBeenCalledTimes(2);
  });

  test('does not fetch on visibility change when user is null', async () => {
    render(<AchievementPanel user={null} />);
    
    // Simulate page becoming visible
    Object.defineProperty(document, 'hidden', {
      writable: true,
      value: false
    });
    
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    
    expect(api.getUserAchievements).not.toHaveBeenCalled();
  });

  test('does not fetch on visibility change when page is hidden', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    // Wait for initial load
    await waitFor(() => {
      expect(api.getUserAchievements).toHaveBeenCalledTimes(1);
    });
    
    // Simulate page becoming hidden
    Object.defineProperty(document, 'hidden', {
      writable: true,
      value: true
    });
    
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    
    expect(api.getUserAchievements).toHaveBeenCalledTimes(1); // No additional call
  });

  test('cleans up visibility change listener on unmount', () => {
    const removeEventListenerSpy = jest.spyOn(document, 'removeEventListener');
    
    const { unmount } = render(<AchievementPanel user={mockUser} />);
    
    unmount();
    
    expect(removeEventListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    
    removeEventListenerSpy.mockRestore();
  });

  test('handles unknown icon names with fallback', async () => {
    const dataWithUnknownIcon = {
      ...mockAchievementsData,
      achievements: [
        {
          id: 1,
          title: 'Unknown Icon Achievement',
          description: 'Test unknown icon',
          rarity: 'common',
          icon: 'UnknownIcon',
          earned: true
        }
      ]
    };
    
    api.getUserAchievements.mockResolvedValue(dataWithUnknownIcon);
    
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Unknown Icon Achievement')).toBeInTheDocument();
      // Should fallback to Trophy icon (2 total: header + achievement)
      expect(screen.getAllByTestId('trophy-icon')).toHaveLength(2);
    });
  });

  test('handles unknown rarity with fallback colors', async () => {
    const dataWithUnknownRarity = {
      ...mockAchievementsData,
      achievements: [
        {
          id: 1,
          title: 'Unknown Rarity Achievement',
          description: 'Test unknown rarity',
          rarity: 'unknown',
          icon: 'Trophy',
          earned: true
        }
      ]
    };
    
    api.getUserAchievements.mockResolvedValue(dataWithUnknownRarity);
    
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Unknown Rarity Achievement')).toBeInTheDocument();
      expect(screen.getByText('Unknown')).toBeInTheDocument();
    });
  });

  test('rounds XP values correctly in progress display', async () => {
    const dataWithDecimalXP = {
      ...mockAchievementsData,
      level_progress: {
        currentLevel: 2,
        currentXP: 123.789,
        nextLevelXP: 1999.234,
        progressPercentage: 6.19
      }
    };
    
    api.getUserAchievements.mockResolvedValue(dataWithDecimalXP);
    
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('123 / 1999 XP')).toBeInTheDocument();
    });
  });

  test('displays achievements section title', async () => {
    render(<AchievementPanel user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Achievements')).toBeInTheDocument();
    });
  });

  test('display different badges', async () => {
    const badgesData = {
      achievements: [
        { id: 1, title: 'uncommon', description: '123', rarity: 'uncommon', icon: 'Star', earned: true },
        { id: 2, title: 'epic', description: '321', rarity: 'epic', icon: 'Target', earned: true },
        { id: 3, title: 'legendary', description: '132', rarity: 'legendary', icon: 'Award', earned: true },
      ],
      level_progress: { currentLevel: 1, currentXP: 0, nextLevelXP: 1000, progressPercentage: 0 }
    };

    api.getUserAchievements.mockResolvedValue(badgesData);

    render(<AchievementPanel user={mockUser} />);

    const uncommonBadge = await screen.findByText('uncommon');
    const uncommonText = screen.getByText('Uncommon');
    expect(uncommonText).toHaveStyle('color: #16a34a');
    expect(uncommonBadge.closest('.achievement-card')).toHaveStyle('background: #dcfce7');

    const epicBadge = screen.getByText('epic');
    const epicText = screen.getByText('Epic');
    expect(epicText).toHaveStyle('color: #a855f7');
    expect(epicBadge.closest('.achievement-card')).toHaveStyle('background: #f3e8ff');

    const legendaryBadge = screen.getByText('legendary');
    const legendaryText = screen.getByText('Legendary');
    expect(legendaryText).toHaveStyle('color: #eab308');
    expect(legendaryBadge.closest('.achievement-card')).toHaveStyle('background: #fef3c7');
  });
});