import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import TimerWarning from './TimerWarning';

jest.mock('./TimerWarning.css', () => ({}));
jest.mock('lucide-react', () => ({
  AlertTriangle: (props) => <svg {...props} data-testid="alert-triangle-icon" />,
  AlertCircle: (props) => <svg {...props} data-testid="alert-circle-icon" />,
  X: (props) => <svg {...props} data-testid="x-icon" />,
}));


jest.useFakeTimers();

describe('TimerWarning', () => {

  afterEach(() => {
    jest.clearAllMocks();
  });
  
  const defaultWarning = {
    message: 'Warning!!!!',
    onClose: jest.fn(),
  };

  test('render time warning correctly ', () => {
    const { container } = render(<TimerWarning {...defaultWarning} />);

    const warningComponent = container.querySelector('.timer-warning');

    expect(warningComponent).toBeInTheDocument();
    expect(screen.getByText(defaultWarning.message)).toBeInTheDocument();
    expect(warningComponent).toHaveClass('timer-warning', 'warning', 'animate-in');
    expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
  });
  
  test('show default icon', () => {
    render(<TimerWarning {...defaultWarning} type="unknown" />);

    expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
  });

  test('handle warning close', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { container } = render(<TimerWarning {...defaultWarning} />);
  
    const warningComponent = container.querySelector('.timer-warning');
    const closeButton = screen.getByLabelText('Close warning');
  
    await user.click(closeButton);
  
    expect(warningComponent).toHaveClass('animate-out');
  
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(container.querySelector('.timer-warning')).not.toBeInTheDocument();
    expect(defaultWarning.onClose).toHaveBeenCalledTimes(1);
  });

  test('handle auto close waring', () => {
    const time = 3000;
    const { container } = render(<TimerWarning {...defaultWarning} duration={time} />);
  
    const warningComponent = container.querySelector('.timer-warning');
    expect(warningComponent).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(time);
    });
    
    expect(warningComponent).toHaveClass('animate-out');

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(container.querySelector('.timer-warning')).not.toBeInTheDocument();
    expect(defaultWarning.onClose).toHaveBeenCalledTimes(1);
  });

  test('cleans up the timer', () => {
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    
    const { unmount } = render(<TimerWarning {...defaultWarning} />);
    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);

    clearTimeoutSpy.mockRestore();
  });

  test('render progress bar', () => {
    const time = 7000;
    render(<TimerWarning {...defaultWarning} duration={time} />);

    const progressBar = document.querySelector('.warning-progress-bar');
    expect(progressBar).toHaveStyle(`animation: warningProgress ${time}ms linear forwards`);
  });

  test('render the critical icon"', () => {
    render(
      <TimerWarning 
        message="This is a critical error." 
        type="critical" 
      />
    );
    expect(screen.getByTestId('alert-triangle-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('alert-circle-icon')).not.toBeInTheDocument();
  });
});