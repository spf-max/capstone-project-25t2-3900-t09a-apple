import React from 'react';
import { render, screen, act } from '@testing-library/react';

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Clock: (props) => <svg data-testid="clock-icon" {...props} />,
  AlertTriangle: (props) => <svg data-testid="alert-triangle-icon" {...props} />,
  AlertCircle: (props) => <svg data-testid="alert-circle-icon" {...props} />
}));

// Mock CSS import
jest.mock('./GameTimer.css', () => {});

import GameTimer from './GameTimer';

describe('GameTimer', () => {
  let mockOnTimeUp, mockOnWarning, mockOnTick;

  beforeEach(() => {
    jest.useFakeTimers();
    mockOnTimeUp = jest.fn();
    mockOnWarning = jest.fn();
    mockOnTick = jest.fn();
    jest.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('renders timer with default 30 minute limit', () => {
    render(<GameTimer />);
    
    expect(screen.getByText('30:00')).toBeInTheDocument();
    expect(screen.getByTestId('clock-icon')).toBeInTheDocument();
  });

  test('renders timer with custom time limit', () => {
    render(<GameTimer timeLimitMinutes={10} />);
    
    expect(screen.getByText('10:00')).toBeInTheDocument();
  });

  test('counts down timer correctly', () => {
    render(<GameTimer timeLimitMinutes={1} onTick={mockOnTick} />);
    
    expect(screen.getByText('01:00')).toBeInTheDocument();
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    expect(screen.getByText('00:59')).toBeInTheDocument();
    expect(mockOnTick).toHaveBeenCalledWith(59);
  });

  test('calls onTimeUp when timer reaches zero', () => {
    render(<GameTimer timeLimitMinutes={0} onTimeUp={mockOnTimeUp} />);
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    expect(mockOnTimeUp).toHaveBeenCalledTimes(1);
    expect(screen.getByText('00:00')).toBeInTheDocument();
  });

  test('pauses timer when isPaused is true', () => {
    render(<GameTimer timeLimitMinutes={1} isPaused={true} />);
    
    expect(screen.getByText('01:00')).toBeInTheDocument();
    
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    
    // Timer should not have advanced
    expect(screen.getByText('01:00')).toBeInTheDocument();
  });

  test('shows warning at 10 minutes', () => {
    render(<GameTimer timeLimitMinutes={11} onWarning={mockOnWarning} />);
    
    // Fast forward to 10 minutes remaining (11*60 - 60 = 600 seconds)
    act(() => {
      jest.advanceTimersByTime(60 * 1000);
    });
    
    expect(mockOnWarning).toHaveBeenCalledWith('10 minutes remaining!', 'warning');
    expect(screen.getByText('10:00')).toBeInTheDocument();
  });

  test('shows warning at 5 minutes', () => {
    render(<GameTimer timeLimitMinutes={6} onWarning={mockOnWarning} />);
    
    // Fast forward to 5 minutes remaining
    act(() => {
      jest.advanceTimersByTime(60 * 1000);
    });
    
    expect(mockOnWarning).toHaveBeenCalledWith('5 minutes remaining!', 'warning');
    expect(screen.getByText('05:00')).toBeInTheDocument();
  });

  test('shows critical warning at 1 minute', () => {
    render(<GameTimer timeLimitMinutes={2} onWarning={mockOnWarning} />);
    
    // Fast forward to 1 minute remaining
    act(() => {
      jest.advanceTimersByTime(60 * 1000);
    });
    
    expect(mockOnWarning).toHaveBeenCalledWith('1 minute remaining!', 'critical');
    expect(screen.getByText('01:00')).toBeInTheDocument();
  });

  test('displays correct timer status classes', () => {
    render(<GameTimer timeLimitMinutes={15} />);
    
    // Normal status (>= 10 minutes)
    expect(screen.getByText('15:00').closest('.game-timer')).toHaveClass('normal');
    expect(screen.getByTestId('clock-icon')).toBeInTheDocument();
  });

  test('displays warning status for 5-9 minutes', () => {
    render(<GameTimer timeLimitMinutes={7} />); // 7 minutes
    
    expect(screen.getByText('07:00').closest('.game-timer')).toHaveClass('warning');
    expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
  });

  test('displays critical status for 1-4 minutes', () => {
    render(<GameTimer timeLimitMinutes={2} />); // 2 minutes
    
    expect(screen.getByText('02:00').closest('.game-timer')).toHaveClass('critical');
    expect(screen.getByTestId('alert-triangle-icon')).toBeInTheDocument();
  });

  test('displays danger status and pulse overlay for less than 1 minute', () => {
    render(<GameTimer timeLimitMinutes={0.5} />); // 30 seconds
    
    expect(screen.getByText('00:30').closest('.game-timer')).toHaveClass('danger');
    expect(screen.getByTestId('alert-triangle-icon')).toBeInTheDocument();
    expect(document.querySelector('.timer-pulse-overlay')).toBeInTheDocument();
  });

  test('formats time correctly', () => {
    render(<GameTimer timeLimitMinutes={1.5} />); // 90 seconds
    
    expect(screen.getByText('01:30')).toBeInTheDocument();
    
    act(() => {
      jest.advanceTimersByTime(35 * 1000);
    });
    
    expect(screen.getByText('00:55')).toBeInTheDocument();
  });

  test('calculates progress percentage correctly', () => {
    render(<GameTimer timeLimitMinutes={2} />); // 120 seconds
    
    const progressBar = document.querySelector('.timer-progress-bar');
    expect(progressBar).toHaveStyle('width: 100%');
    
    act(() => {
      jest.advanceTimersByTime(60 * 1000); // 60 seconds passed
    });
    
    // Should be 50% remaining
    expect(progressBar).toHaveStyle('width: 50%');
  });

  test('calls onTick callback on each second', () => {
    render(<GameTimer timeLimitMinutes={1} onTick={mockOnTick} />);
    
    // Initial call
    expect(mockOnTick).toHaveBeenCalledWith(60);
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    expect(mockOnTick).toHaveBeenCalledWith(59);
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    expect(mockOnTick).toHaveBeenCalledWith(58);
    expect(mockOnTick).toHaveBeenCalledTimes(3); // Initial + 2 ticks
  });

  test('warning callbacks are only called once per threshold', () => {
    render(<GameTimer timeLimitMinutes={11} onWarning={mockOnWarning} />);
    
    // Fast forward to 10 minutes exactly
    act(() => {
      jest.advanceTimersByTime(60 * 1000);
    });
    
    expect(mockOnWarning).toHaveBeenCalledTimes(1);
    expect(mockOnWarning).toHaveBeenCalledWith('10 minutes remaining!', 'warning');
    
    // Continue counting down - should not call warning again
    act(() => {
      jest.advanceTimersByTime(10 * 1000);
    });
    
    expect(mockOnWarning).toHaveBeenCalledTimes(1);
  });

  test('applies custom className', () => {
    render(<GameTimer className="custom-timer" />);
    
    expect(screen.getByText('30:00').closest('.game-timer')).toHaveClass('custom-timer');
  });

  test('handles edge case of zero time limit', () => {
    render(<GameTimer timeLimitMinutes={0} onTimeUp={mockOnTimeUp} />);
    
    expect(screen.getByText('00:00')).toBeInTheDocument();
    
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    expect(mockOnTimeUp).toHaveBeenCalledTimes(1);
  });

  test('stops timer and calls onTimeUp when reaching zero', () => {
    render(<GameTimer timeLimitMinutes={0.02} onTimeUp={mockOnTimeUp} onTick={mockOnTick} />); // ~1 second
    
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    
    expect(mockOnTimeUp).toHaveBeenCalledTimes(1);
    expect(screen.getByText('00:00')).toBeInTheDocument();
    
    // Verify timer has stopped by advancing more time
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    
    // onTimeUp should still only be called once
    expect(mockOnTimeUp).toHaveBeenCalledTimes(1);
  });
});