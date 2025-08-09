// import React from 'react'; // Not needed in modern React testing
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

// Mock styled-components and dependencies
jest.mock('styled-components', () => {
  const React = require('react');

  const styledComponent = (tag) => (strings, ...exprs) => (props) => {
    exprs.forEach((ex) => {
      if (typeof ex === 'function') {
        try { ex(props); } catch {}
      }
    });
    return React.createElement(tag, props, props.children);
  };

  const styled = (component) => styledComponent(typeof component === 'string' ? component : 'div');
  styled.div = styledComponent('div');
  styled.button = styledComponent('button');
  styled.h3 = styledComponent('h3');
  styled.p = styledComponent('p');
  styled.input = styledComponent('input');
  styled.img = styledComponent('img');
  styled.span = styledComponent('span');

  const createGlobalStyle = () => () => null;

  return { __esModule: true, default: styled, styled, createGlobalStyle };
});

jest.mock('simplebar-react', () => (props) => require('react').createElement('div', props));
jest.mock('simplebar-react/dist/simplebar.min.css', () => {});
jest.mock('react-toastify', () => ({
  ToastContainer: (props) => require('react').createElement('div', props),
  toast: {
    success: jest.fn(),
    error: jest.fn()
  }
}));

jest.mock('lucide-react', () => ({
  X: (props) => require('react').createElement('svg', props),
  ZoomIn: (props) => require('react').createElement('svg', props)
}));

// Mock font and image imports
jest.mock('../../assets/fonts/BungeeTint-Regular.ttf', () => 'mock-font.ttf');
jest.mock('../../assets/puzzle-background/puzzleBackground2.webp', () => 'mock-bg2.webp');

import TrueOrFalseModal from './TrueOrFalseModal';
import { toast } from 'react-toastify';

describe('TrueOrFalseModal', () => {
  const defaultPuzzle = {
    question: 'The Earth is round.',
    answer: 'true',
    image: 'https://example.com/earth.jpg'
  };

  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    puzzle: defaultPuzzle,
    attemptCount: 0,
    onSubmit: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal with question and true/false options', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    expect(screen.getByText('True Or False')).toBeInTheDocument();
    expect(screen.getByText('The Earth is round.')).toBeInTheDocument();
    
    // Check both options are rendered
    expect(screen.getByText('True')).toBeInTheDocument();
    expect(screen.getByText('False')).toBeInTheDocument();
    
    // Should always have exactly 2 options
    const radioButtons = screen.getAllByRole('radio');
    expect(radioButtons).toHaveLength(2);
  });

  test('renders puzzle image when provided', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const image = screen.getByAltText('puzzle');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/earth.jpg');
  });

  test('handles true option selection', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    fireEvent.click(trueOption);
    
    // Check radio button is selected
    const radioButtons = screen.getAllByRole('radio');
    const trueRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('True')
    );
    expect(trueRadio).toBeChecked();
  });

  test('handles false option selection', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const falseOption = screen.getByText('False');
    fireEvent.click(falseOption);
    
    // Check radio button is selected
    const radioButtons = screen.getAllByRole('radio');
    const falseRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('False')
    );
    expect(falseRadio).toBeChecked();
  });

  test('submits correct answer (true)', async () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(trueOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'true',
        isCorrect: true,
        puzzle: defaultPuzzle
      });
    });
    
    expect(toast.success).toHaveBeenCalledWith('Correct! Puzzle solved!');
    expect(screen.getByText('Submitted')).toBeInTheDocument();
  });

  test('submits incorrect answer (false) and shows try again', async () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const falseOption = screen.getByText('False');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(falseOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'false',
        isCorrect: false,
        puzzle: defaultPuzzle
      });
    });
    
    expect(toast.error).toHaveBeenCalledWith('Incorrect answer. Think carefully and try again.');
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  test('submits correct answer when false is correct', async () => {
    const falsePuzzle = {
      ...defaultPuzzle,
      question: 'The Earth is flat.',
      answer: 'false'
    };

    render(<TrueOrFalseModal {...defaultProps} puzzle={falsePuzzle} />);
    
    const falseOption = screen.getByText('False');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(falseOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'false',
        isCorrect: true,
        puzzle: falsePuzzle
      });
    });
    
    expect(toast.success).toHaveBeenCalledWith('Correct! Puzzle solved!');
  });

  test('disables submit button when no option selected', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const submitButton = screen.getByText('Submit Answer');
    expect(submitButton).toBeDisabled();
  });

  test('enables submit button when option is selected', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(trueOption);
    expect(submitButton).not.toBeDisabled();
  });

  test('disables options after submission', async () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(trueOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Submitted')).toBeInTheDocument();
    });
    
    // Options should be disabled after submission
    const radioButtons = screen.getAllByRole('radio');
    radioButtons.forEach(radio => {
      expect(radio).toBeDisabled();
    });
  });

  test('shows attempt count when greater than 0', () => {
    render(<TrueOrFalseModal {...defaultProps} attemptCount={2} />);
    
    expect(screen.getByText('Previous attempts: 2')).toBeInTheDocument();
  });

  test('resets modal when try again is clicked', async () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const falseOption = screen.getByText('False');
    const submitButton = screen.getByText('Submit Answer');
    
    // Submit incorrect answer
    fireEvent.click(falseOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
    
    // Click try again
    const tryAgainButton = screen.getByText('Try Again');
    fireEvent.click(tryAgainButton);
    
    // Modal should be reset
    expect(screen.getByText('Submit Answer')).toBeInTheDocument();
    expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
    
    // No option should be selected
    const radioButtons = screen.getAllByRole('radio');
    radioButtons.forEach(radio => {
      expect(radio).not.toBeChecked();
    });
  });

  test('closes modal when close button is clicked', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('opens image modal when image is clicked', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const puzzleImage = screen.getByAltText('puzzle');
    fireEvent.click(puzzleImage);
    
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
  });

  test('closes image modal when close button is clicked', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    // Open image modal
    const puzzleImage = screen.getByAltText('puzzle');
    fireEvent.click(puzzleImage);
    
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
    
    // Close image modal
    const closeButtons = screen.getAllByRole('button');
    const imageCloseButton = closeButtons.find(button => 
      button.closest('div').querySelector('img[alt="Puzzle Full Size"]')
    );
    
    if (imageCloseButton) {
      fireEvent.click(imageCloseButton);
    }
    
    expect(screen.queryByAltText('Puzzle Full Size')).not.toBeInTheDocument();
  });

  test('handles puzzle without image', () => {
    const puzzleWithoutImage = {
      ...defaultPuzzle,
      image: null
    };

    render(
      <TrueOrFalseModal 
        {...defaultProps} 
        puzzle={puzzleWithoutImage}
      />
    );
    
    expect(screen.getByText('The Earth is round.')).toBeInTheDocument();
    expect(screen.queryByAltText('puzzle')).not.toBeInTheDocument();
  });

  test('prevents option selection after submission', async () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    const falseOption = screen.getByText('False');
    const submitButton = screen.getByText('Submit Answer');
    
    // Select and submit
    fireEvent.click(trueOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Submitted')).toBeInTheDocument();
    });
    
    // Try to select different option after submission
    fireEvent.click(falseOption);
    
    // True should still be selected
    const radioButtons = screen.getAllByRole('radio');
    const trueRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('True')
    );
    const falseRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('False')
    );
    
    expect(trueRadio).toBeChecked();
    expect(falseRadio).not.toBeChecked();
  });

  test('handles switching between options before submission', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
    
    const trueOption = screen.getByText('True');
    const falseOption = screen.getByText('False');
    
    // Select true first
    fireEvent.click(trueOption);
    let radioButtons = screen.getAllByRole('radio');
    let trueRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('True')
    );
    expect(trueRadio).toBeChecked();
    
    // Switch to false
    fireEvent.click(falseOption);
    radioButtons = screen.getAllByRole('radio');
    const falseRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('False')
    );
    trueRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('True')
    );
    
    expect(falseRadio).toBeChecked();
    expect(trueRadio).not.toBeChecked();
  });

  test('prevents event propagation on modal container click', () => {
    const overlayClickSpy = jest.fn();
    
    render(
      <div onClick={overlayClickSpy}>
        <TrueOrFalseModal {...defaultProps} />
      </div>
    );
    
    // Click on modal container (not overlay)
    const modalTitle = screen.getByText('True Or False');
    fireEvent.click(modalTitle.closest('div'));
    
    expect(overlayClickSpy).not.toHaveBeenCalled();
  });

  test('uses normalized options regardless of puzzle options', () => {
    const puzzleWithOptions = {
      ...defaultPuzzle,
      options: ['Yes', 'No', 'Maybe'] // Should be ignored
    };

    render(
      <TrueOrFalseModal 
        {...defaultProps} 
        puzzle={puzzleWithOptions}
      />
    );
    
    // Should still only show True/False options
    expect(screen.getByText('True')).toBeInTheDocument();
    expect(screen.getByText('False')).toBeInTheDocument();
    expect(screen.queryByText('Yes')).not.toBeInTheDocument();
    expect(screen.queryByText('No')).not.toBeInTheDocument();
    expect(screen.queryByText('Maybe')).not.toBeInTheDocument();
    
    const radioButtons = screen.getAllByRole('radio');
    expect(radioButtons).toHaveLength(2);
  });

  test('handle option selection via radio change', () => {
    render(<TrueOrFalseModal {...defaultProps} />);
  
    const container1 = screen.getByText('True').closest('div');
    const radio1 = within(container1).getByRole('radio');

    const container2 = screen.getByText('False').closest('div');
    const radio2 = within(container2).getByRole('radio');

    fireEvent.click(radio1);
    expect(radio1).toBeChecked();
  
    fireEvent.click(radio2);
    expect(radio2).toBeChecked();
    expect(radio1).not.toBeChecked();
  });
});