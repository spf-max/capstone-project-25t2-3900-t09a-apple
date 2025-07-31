import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Mock styled-components and dependencies
jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => () => component;
  styledFunction.div = () => (props) => React.createElement('div', props);
  styledFunction.button = () => (props) => React.createElement('button', props);
  styledFunction.h3 = () => (props) => React.createElement('h3', props);
  styledFunction.p = () => (props) => React.createElement('p', props);
  styledFunction.img = () => (props) => React.createElement('img', props);
  styledFunction.span = () => (props) => React.createElement('span', props);
  styledFunction.input = () => (props) => React.createElement('input', props);
  
  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction,
    createGlobalStyle: () => () => null
  };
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
jest.mock('../../assets/puzzle-background/puzzleBackground1.webp', () => 'mock-bg.webp');

import MultipleChoiceModal from './MultipleChoiceModal';
import { toast } from 'react-toastify';

describe('MultipleChoiceModal', () => {
  const defaultPuzzle = {
    question: 'What is the capital of France?',
    answer: 'Paris',
    options: ['London', 'Berlin', 'Paris', 'Madrid'],
    image: 'https://example.com/image.jpg'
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

  test('renders modal with question and options', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    expect(screen.getByText('Multiple Choice')).toBeInTheDocument();
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
    
    // Check all options are rendered
    expect(screen.getByText('London')).toBeInTheDocument();
    expect(screen.getByText('Berlin')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.getByText('Madrid')).toBeInTheDocument();
  });

  test('renders puzzle image when provided', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const image = screen.getByAltText('puzzle');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
  });

  test('handles option selection', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const parisOption = screen.getByText('Paris');
    fireEvent.click(parisOption);
    
    // Check radio button is selected
    const radioButtons = screen.getAllByRole('radio');
    const parisRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('Paris')
    );
    expect(parisRadio).toBeChecked();
  });

  test('submits correct answer', async () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const parisOption = screen.getByText('Paris');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(parisOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'Paris',
        isCorrect: true,
        puzzle: defaultPuzzle
      });
    });
    
    expect(toast.success).toHaveBeenCalledWith('Correct! Puzzle solved!');
    expect(screen.getByText('Submitted')).toBeInTheDocument();
  });

  test('submits incorrect answer and shows try again', async () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const londonOption = screen.getByText('London');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(londonOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'London',
        isCorrect: false,
        puzzle: defaultPuzzle
      });
    });
    
    expect(toast.error).toHaveBeenCalledWith('Incorrect answer. Think carefully and try again.');
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  test('disables submit button when no option selected', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const submitButton = screen.getByText('Submit Answer');
    expect(submitButton).toBeDisabled();
  });

  test('disables options after submission', async () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const parisOption = screen.getByText('Paris');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.click(parisOption);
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
    render(<MultipleChoiceModal {...defaultProps} attemptCount={3} />);
    
    expect(screen.getByText('Previous attempts: 3')).toBeInTheDocument();
  });

  test('resets modal when try again is clicked', async () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const londonOption = screen.getByText('London');
    const submitButton = screen.getByText('Submit Answer');
    
    // Submit incorrect answer
    fireEvent.click(londonOption);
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
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('opens image modal when image is clicked', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const puzzleImage = screen.getByAltText('puzzle');
    fireEvent.click(puzzleImage);
    
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
  });

  test('closes image modal when close button is clicked', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    // Open image modal
    const puzzleImage = screen.getByAltText('puzzle');
    fireEvent.click(puzzleImage);
    
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
    
    // Close image modal - find the close button in the image modal
    const closeButtons = screen.getAllByRole('button');
    const imageCloseButton = closeButtons.find(button => 
      button.closest('div').querySelector('img[alt="Puzzle Full Size"]')
    );
    
    if (imageCloseButton) {
      fireEvent.click(imageCloseButton);
    }
    
    expect(screen.queryByAltText('Puzzle Full Size')).not.toBeInTheDocument();
  });

  test('handles object-formatted options', () => {
    const puzzleWithObjectOptions = {
      ...defaultPuzzle,
      options: [
        { text: 'London', value: 'london' },
        { text: 'Berlin', value: 'berlin' },
        { text: 'Paris', value: 'paris' },
        { text: 'Madrid', value: 'madrid' }
      ],
      answer: 'paris'
    };

    render(
      <MultipleChoiceModal 
        {...defaultProps} 
        puzzle={puzzleWithObjectOptions}
      />
    );
    
    expect(screen.getByText('London')).toBeInTheDocument();
    expect(screen.getByText('Berlin')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.getByText('Madrid')).toBeInTheDocument();
  });

  test('filters out empty options', () => {
    const puzzleWithEmptyOptions = {
      ...defaultPuzzle,
      options: ['London', '', 'Paris', null, 'Madrid', undefined]
    };

    render(
      <MultipleChoiceModal 
        {...defaultProps} 
        puzzle={puzzleWithEmptyOptions}
      />
    );
    
    expect(screen.getByText('London')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.getByText('Madrid')).toBeInTheDocument();
    
    // Should not render empty options
    const radioButtons = screen.getAllByRole('radio');
    expect(radioButtons).toHaveLength(3);
  });

  test('handles puzzle without options', () => {
    const puzzleWithoutOptions = {
      ...defaultPuzzle,
      options: []
    };

    render(
      <MultipleChoiceModal 
        {...defaultProps} 
        puzzle={puzzleWithoutOptions}
      />
    );
    
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
    
    // Should not have any radio buttons
    const radioButtons = screen.queryAllByRole('radio');
    expect(radioButtons).toHaveLength(0);
  });

  test('handles puzzle without image', () => {
    const puzzleWithoutImage = {
      ...defaultPuzzle,
      image: null
    };

    render(
      <MultipleChoiceModal 
        {...defaultProps} 
        puzzle={puzzleWithoutImage}
      />
    );
    
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
    expect(screen.queryByAltText('puzzle')).not.toBeInTheDocument();
  });

  test('prevents event propagation on modal container click', () => {
    const overlayClickSpy = jest.fn();
    
    render(
      <div onClick={overlayClickSpy}>
        <MultipleChoiceModal {...defaultProps} />
      </div>
    );
    
    // Click on modal container (not overlay)
    const modalTitle = screen.getByText('Multiple Choice');
    fireEvent.click(modalTitle.closest('div'));
    
    expect(overlayClickSpy).not.toHaveBeenCalled();
  });

  test('has proper modal structure for overlay functionality', () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    // Verify modal has the expected elements for overlay interaction
    expect(screen.getByText('Multiple Choice')).toBeInTheDocument();
    expect(screen.getByText('Close')).toBeInTheDocument();
    
    // The close button should work as expected
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('prevents option selection after submission', async () => {
    render(<MultipleChoiceModal {...defaultProps} />);
    
    const parisOption = screen.getByText('Paris');
    const londonOption = screen.getByText('London');
    const submitButton = screen.getByText('Submit Answer');
    
    // Select and submit
    fireEvent.click(parisOption);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Submitted')).toBeInTheDocument();
    });
    
    // Try to select different option after submission
    fireEvent.click(londonOption);
    
    // Paris should still be selected
    const radioButtons = screen.getAllByRole('radio');
    const parisRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('Paris')
    );
    const londonRadio = radioButtons.find(radio => 
      radio.closest('div').textContent.includes('London')
    );
    
    expect(parisRadio).toBeChecked();
    expect(londonRadio).not.toBeChecked();
  });
});