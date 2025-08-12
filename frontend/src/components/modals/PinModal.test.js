import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

// Mock react-bootstrap components
jest.mock('react-bootstrap', () => ({
  Modal: ({ children, show, onHide, centered, ...props }) => 
    show ? require('react').createElement('div', { ...props, 'data-testid': 'modal' }, children) : null,
  Button: ({ children, onClick, disabled, variant, ...props }) => 
    require('react').createElement('button', { 
      ...props, 
      onClick: disabled ? undefined : onClick, 
      disabled,
      'data-variant': variant 
    }, children)
}));

// Add Modal subcomponents
jest.mock('react-bootstrap', () => ({
  ...jest.requireActual('react-bootstrap'),
  Modal: Object.assign(
    ({ children, show, onHide, centered, ...props }) => 
      show ? require('react').createElement('div', { ...props, 'data-testid': 'modal' }, children) : null,
    {
      Header: ({ children, closeButton }) => 
        require('react').createElement('div', { 'data-testid': 'modal-header' }, 
          children,
          closeButton && require('react').createElement('button', { 'data-testid': 'close-button' })
        ),
      Title: ({ children }) => 
        require('react').createElement('h5', { 'data-testid': 'modal-title' }, children),
      Body: ({ children }) => 
        require('react').createElement('div', { 'data-testid': 'modal-body' }, children),
      Footer: ({ children }) => 
        require('react').createElement('div', { 'data-testid': 'modal-footer' }, children)
    }
  ),
  Button: ({ children, onClick, disabled, variant, ...props }) => 
    require('react').createElement('button', { 
      ...props, 
      onClick: disabled ? undefined : onClick, 
      disabled,
      'data-variant': variant 
    }, children),
  Form: ({ children }) => require('react').createElement('form', {}, children),
  InputGroup: ({ children }) => require('react').createElement('div', {}, children)
}));

// Mock styled-components
jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => (styles) => (props) => React.createElement(component, props);
  styledFunction.div = (styles) => (props) => React.createElement('div', props);
  
  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction
  };
});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Copy: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'copy-icon' }),
  Check: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'check-icon' })
}));

import PinModal from './PinModal';

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn()
  }
});

describe('PinModal', () => {
  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    roomTitle: 'Geography Quiz',
    pin: null,
    onGeneratePin: jest.fn(),
    isGenerating: false
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test('renders modal when show is true', () => {
    render(<PinModal {...defaultProps} />);
    
    expect(screen.getByTestId('modal')).toBeInTheDocument();
    expect(screen.getByText('Room Access PIN')).toBeInTheDocument();
    expect(screen.getByText('Generate a PIN for students to join the room:')).toBeInTheDocument();
    expect(screen.getByText('"Geography Quiz"')).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    render(<PinModal {...defaultProps} show={false} />);
    
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  test('displays placeholder when no PIN is generated', () => {
    render(<PinModal {...defaultProps} />);
    
    expect(screen.getByText('----')).toBeInTheDocument();
    expect(screen.getByText('Generate PIN')).toBeInTheDocument();
    expect(screen.queryByText('Copy PIN')).not.toBeInTheDocument();
  });

  test('displays generating state', () => {
    render(<PinModal {...defaultProps} isGenerating={true} />);
    
    expect(screen.getAllByText('Generating...')).toHaveLength(2); // PIN display and button
    expect(screen.getByRole('button', { name: /generating/i })).toBeDisabled();
  });

  test('displays PIN when generated', () => {
    render(<PinModal {...defaultProps} pin="1234" />);
    
    expect(screen.getByText('1234')).toBeInTheDocument();
    expect(screen.getByText('Students can use this 4-digit PIN to join your game room.')).toBeInTheDocument();
    expect(screen.getByText('Copy PIN')).toBeInTheDocument();
    expect(screen.queryByText('Generate PIN')).not.toBeInTheDocument();
  });

  test('calls onGeneratePin when generate button is clicked', () => {
    render(<PinModal {...defaultProps} />);
    
    const generateButton = screen.getByText('Generate PIN');
    fireEvent.click(generateButton);
    
    expect(defaultProps.onGeneratePin).toHaveBeenCalledTimes(1);
  });

  test('does not call onGeneratePin when button is disabled', () => {
    render(<PinModal {...defaultProps} isGenerating={true} />);
    
    const generateButton = screen.getByRole('button', { name: /generating/i });
    fireEvent.click(generateButton);
    
    expect(defaultProps.onGeneratePin).not.toHaveBeenCalled();
  });

  test('calls onHide when close button is clicked', () => {
    render(<PinModal {...defaultProps} />);
    
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('copies PIN to clipboard when copy button is clicked', async () => {
    navigator.clipboard.writeText = jest.fn().mockResolvedValue();
    
    render(<PinModal {...defaultProps} pin="1234" />);
    
    const copyButton = screen.getByText('Copy PIN');
    fireEvent.click(copyButton);
    
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('1234');
    
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
      expect(screen.getByTestId('check-icon')).toBeInTheDocument();
    });
  });

  test('shows copy feedback temporarily', async () => {
    navigator.clipboard.writeText = jest.fn().mockResolvedValue();
    
    render(<PinModal {...defaultProps} pin="1234" />);
    
    const copyButton = screen.getByText('Copy PIN');
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
    
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    
    await waitFor(() => {
      expect(screen.getByText('Copy PIN')).toBeInTheDocument();
      expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    });
  });

  test('handles clipboard copy failure gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    navigator.clipboard.writeText = jest.fn().mockRejectedValue(new Error('Clipboard error'));
    
    render(<PinModal {...defaultProps} pin="1234" />);
    
    const copyButton = screen.getByText('Copy PIN');
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to copy PIN:', expect.any(Error));
    });
    
    // Should not show copied state on error
    expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
    expect(screen.getByText('Copy PIN')).toBeInTheDocument();
    
    consoleSpy.mockRestore();
  });

  test('does not attempt to copy when PIN is empty', async () => {
    navigator.clipboard.writeText = jest.fn().mockResolvedValue();
    
    render(<PinModal {...defaultProps} pin="" />);
    
    // Copy button should not be visible when PIN is empty
    expect(screen.queryByText('Copy PIN')).not.toBeInTheDocument();
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  test('renders with different room titles', () => {
    const { rerender } = render(<PinModal {...defaultProps} roomTitle="Math Challenge" />);
    
    expect(screen.getByText('"Math Challenge"')).toBeInTheDocument();
    
    rerender(<PinModal {...defaultProps} roomTitle="History Quiz" />);
    
    expect(screen.getByText('"History Quiz"')).toBeInTheDocument();
    expect(screen.queryByText('"Math Challenge"')).not.toBeInTheDocument();
  });

  test('handles undefined room title', () => {
    render(<PinModal {...defaultProps} roomTitle={undefined} />);
    
    expect(screen.getByText('""')).toBeInTheDocument();
  });

  test('displays correct icons in copy button states', async () => {
    navigator.clipboard.writeText = jest.fn().mockResolvedValue();
    
    render(<PinModal {...defaultProps} pin="1234" />);
    
    // Initial state should show copy icon
    expect(screen.getByTestId('copy-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('check-icon')).not.toBeInTheDocument();
    
    const copyButton = screen.getByText('Copy PIN');
    fireEvent.click(copyButton);
    
    // After clicking should show check icon
    await waitFor(() => {
      expect(screen.getByTestId('check-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('copy-icon')).not.toBeInTheDocument();
    });
    
    // After timeout should revert to copy icon
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    
    await waitFor(() => {
      expect(screen.getByTestId('copy-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('check-icon')).not.toBeInTheDocument();
    });
  });

  test('handles PIN value changes correctly', () => {
    const { rerender } = render(<PinModal {...defaultProps} pin={null} />);
    
    expect(screen.getByText('----')).toBeInTheDocument();
    expect(screen.getByText('Generate PIN')).toBeInTheDocument();
    
    rerender(<PinModal {...defaultProps} pin="5678" />);
    
    expect(screen.getByText('5678')).toBeInTheDocument();
    expect(screen.getByText('Copy PIN')).toBeInTheDocument();
    expect(screen.queryByText('Generate PIN')).not.toBeInTheDocument();
  });

  test('maintains correct button states during generation', () => {
    const { rerender } = render(<PinModal {...defaultProps} isGenerating={false} />);
    
    const generateButton = screen.getByText('Generate PIN');
    expect(generateButton).not.toBeDisabled();
    
    rerender(<PinModal {...defaultProps} isGenerating={true} />);
    
    const generatingButton = screen.getByRole('button', { name: /generating/i });
    expect(generatingButton).toBeDisabled();
  });

  test('does not show instructional text when PIN is not generated', () => {
    render(<PinModal {...defaultProps} pin={null} />);
    
    expect(screen.queryByText('Students can use this 4-digit PIN to join your game room.')).not.toBeInTheDocument();
  });

  test('shows instructional text when PIN is generated', () => {
    render(<PinModal {...defaultProps} pin="1234" />);
    
    expect(screen.getByText('Students can use this 4-digit PIN to join your game room.')).toBeInTheDocument();
  });

  test('handles multiple copy attempts', async () => {
    navigator.clipboard.writeText = jest.fn().mockResolvedValue();
    
    render(<PinModal {...defaultProps} pin="1234" />);
    
    const copyButton = screen.getByText('Copy PIN');
    
    // First copy
    fireEvent.click(copyButton);
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
    
    // Wait for reset
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    
    await waitFor(() => {
      expect(screen.getByText('Copy PIN')).toBeInTheDocument();
    });
    
    // Second copy
    fireEvent.click(screen.getByText('Copy PIN'));
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
    
    expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(2);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('1234');
  });
});