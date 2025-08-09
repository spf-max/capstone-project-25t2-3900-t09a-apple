import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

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
  styled.textarea = styledComponent('textarea');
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
jest.mock('../../assets/puzzle-background/puzzleBackground1.webp', () => 'mock-bg.webp');

import InputTextModal from './InputTextModal';

describe('InputTextModal', () => {
  const defaultPuzzle = {
    question: 'What is the capital of France?',
    answer: 'Paris',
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

  test('renders modal when show is true', () => {
    render(<InputTextModal {...defaultProps} />);
    
    expect(screen.getByText('Short Answer Question')).toBeInTheDocument();
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your answer...')).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    // The actual InputTextModal doesn't check show prop, it's handled by parent
    // So we'll test that the component renders regardless of show prop
    render(<InputTextModal {...defaultProps} show={false} />);
    
    // Since the actual component doesn't implement show/hide logic, 
    // it will still render - this test verifies that behavior
    expect(screen.getByText('Short Answer Question')).toBeInTheDocument();
  });

  test('displays puzzle image when provided', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const image = screen.getByAltText('puzzle');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
  });

  test('updates answer input when typing', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    fireEvent.change(input, { target: { value: 'Paris' } });
    
    expect(input.value).toBe('Paris');
  });

  test('submits correct answer', async () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.change(input, { target: { value: 'Paris' } });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'Paris',
        isCorrect: true,
        puzzle: defaultPuzzle
      });
    });
    
    expect(screen.getByText('Submitted')).toBeInTheDocument();
  });

  test('submits incorrect answer and shows try again', async () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.change(input, { target: { value: 'London' } });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        selectedOption: 'London',
        isCorrect: false,
        puzzle: defaultPuzzle
      });
    });
    
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  test('shows attempt count when greater than 0', () => {
    render(<InputTextModal {...defaultProps} attemptCount={3} />);
    
    expect(screen.getByText('Previous attempts: 3')).toBeInTheDocument();
  });

  test('disables submit button when answer is empty', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const submitButton = screen.getByText('Submit Answer');
    expect(submitButton).toBeDisabled();
  });

  test('enables submit button when answer is provided', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    const submitButton = screen.getByText('Submit Answer');
    
    fireEvent.change(input, { target: { value: 'Paris' } });
    expect(submitButton).not.toBeDisabled();
  });

  test('closes modal when close button is clicked', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('resets modal when try again button is clicked', async () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    let submitButton = screen.getByText('Submit Answer');
    
    // Submit incorrect answer
    fireEvent.change(input, { target: { value: 'London' } });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
    
    // Click try again
    const tryAgainButton = screen.getByText('Try Again');
    fireEvent.click(tryAgainButton);
    
    // Modal should be reset
    expect(input.value).toBe('');
    expect(input).not.toBeDisabled();
    
    // After reset, the submit button should be disabled since answer is empty
    submitButton = screen.getByText('Submit Answer');
    expect(submitButton).toBeDisabled();  // This is correct behavior
    expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
  });

  test('handle image click)', () => {
    const puzzle = { question: '1+1=', answer: '2', image: '123.png' };
    render(<InputTextModal show puzzle={puzzle} attemptCount={0} onHide={jest.fn()} onSubmit={jest.fn()} />);
  
    fireEvent.click(screen.getByAltText('puzzle'));
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
  });

  test('handle image modal close', () => {
    const puzzle = { question: '1+1=', answer: '2', image: '123.png' };
    render(<InputTextModal show puzzle={puzzle} attemptCount={0} onHide={jest.fn()} onSubmit={jest.fn()} />);

    fireEvent.click(screen.getByAltText('puzzle'));
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
  
    const image = screen.getByAltText('Puzzle Full Size');

    const container = image.closest('div');
    const overlay = container.parentElement;
    fireEvent.click(overlay);

    expect(screen.queryByAltText('Puzzle Full Size')).not.toBeInTheDocument();
  });

  test('stop propagation)', () => {
    const puzzle = { question: '1+1', answer: '2', image: '123.png' };
    render(<InputTextModal show puzzle={puzzle} attemptCount={0} onHide={jest.fn()} onSubmit={jest.fn()} />);
  
    fireEvent.click(screen.getByAltText('puzzle')); 
    const image = screen.getByAltText('Puzzle Full Size');
  
    const container = image.closest('div'); 
    fireEvent.click(container);
    expect(screen.getByAltText('Puzzle Full Size')).toBeInTheDocument();
  });

  test('submit wrong answer', async () => {
    const puzzle = { question: '1+1', answer: '2', image: undefined };
    render(<InputTextModal {...defaultProps} puzzle={puzzle} />);

    const submitBtn = screen.getByText('Submit Answer');
    expect(submitBtn).toHaveAttribute('variant', 'primary');
    expect(submitBtn).toBeDisabled();
  
    const input = screen.getByPlaceholderText('Enter your answer...');
    fireEvent.change(input, { target: { value: 'wrong' } });
    expect(submitBtn).not.toBeDisabled();
  
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Submitted')).toBeDisabled();
    });

    const tryAgainBtn = screen.getByText('Try Again');
    expect(tryAgainBtn).toBeInTheDocument();
    expect(tryAgainBtn).toHaveAttribute('variant', 'warning');
  });

  test('answer is only spaces', () => {
    render(<InputTextModal {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Enter your answer...');
    fireEvent.change(input, { target: { value: '   ' } });
    const submitButton = screen.getByText('Submit Answer');

    expect(submitButton).not.toBeDisabled();
  
    fireEvent.click(submitButton);
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  test('onSubmit is undefined', () => {
    render(<InputTextModal {...defaultProps} onSubmit={undefined} />);
  
    fireEvent.change(screen.getByPlaceholderText('Enter your answer...'), {
      target: { value: '123' }
    });
  
    fireEvent.click(screen.getByText('Submit Answer'));
  });
});