import { render, screen, fireEvent } from '@testing-library/react';

// Mock CSS import
jest.mock('./LoadingErrorWrapper.css', () => {});

// Mock lucide-react
jest.mock('lucide-react', () => ({
  RefreshCw: (props) => require('react').createElement('svg', props)
}));

import LoadingErrorWrapper from './LoadingErrorWrapper';

describe('LoadingErrorWrapper', () => {
  const defaultProps = {
    isLoading: false,
    error: null,
    onRetry: jest.fn(),
    children: <div>Test Content</div>
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders children when not loading and no error', () => {
    render(<LoadingErrorWrapper {...defaultProps} />);
    
    expect(screen.getByText('Test Content')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
  });

  test('renders loading state when isLoading is true', () => {
    render(<LoadingErrorWrapper {...defaultProps} isLoading={true} />);
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('Test Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
    
    // Check loading spinner exists
    const loadingWrapper = document.querySelector('.loading-wrapper');
    expect(loadingWrapper).toBeInTheDocument();
    
    const spinner = document.querySelector('.loading-spinner');
    expect(spinner).toBeInTheDocument();
  });

  test('renders error state when error is provided', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Something went wrong!" 
      />
    );
    
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong!')).toBeInTheDocument();
    expect(screen.queryByText('Test Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    
    // Check error wrapper exists
    const errorWrapper = document.querySelector('.error-wrapper');
    expect(errorWrapper).toBeInTheDocument();
  });

  test('renders retry button when error and onRetry are provided', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Network error occurred"
        onRetry={defaultProps.onRetry}
      />
    );
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toBeInTheDocument();
    expect(retryButton).toHaveClass('retry-button');
    
    // Check button contains icon and text
    expect(retryButton.querySelector('svg')).toBeInTheDocument();
    expect(retryButton).toHaveTextContent('Retry');
  });

  test('does not render retry button when onRetry is not provided', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Network error occurred"
        onRetry={null}
      />
    );
    
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Network error occurred')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  test('calls onRetry when retry button is clicked', () => {
    const mockOnRetry = jest.fn();
    
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="API call failed"
        onRetry={mockOnRetry}
      />
    );
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryButton);
    
    expect(mockOnRetry).toHaveBeenCalledTimes(1);
  });

  test('prioritizes loading state over error state', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        isLoading={true}
        error="This error should not show"
      />
    );
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
    expect(screen.queryByText('This error should not show')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Content')).not.toBeInTheDocument();
  });

  test('prioritizes error state over children', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        isLoading={false}
        error="Error occurred"
      />
    );
    
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Error occurred')).toBeInTheDocument();
    expect(screen.queryByText('Test Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });

  test('handles empty error message', () => {
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error=""
        onRetry={defaultProps.onRetry}
      />
    );
    
    // Empty string is falsy, so children should render instead
    expect(screen.getByText('Test Content')).toBeInTheDocument();
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  test('handles complex children content', () => {
    const complexChildren = (
      <div>
        <h1>Complex Content</h1>
        <p>This is a paragraph</p>
        <button>Action Button</button>
      </div>
    );

    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        children={complexChildren}
      />
    );
    
    expect(screen.getByText('Complex Content')).toBeInTheDocument();
    expect(screen.getByText('This is a paragraph')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action Button' })).toBeInTheDocument();
  });

  test('applies correct CSS classes', () => {
    const { rerender } = render(
      <LoadingErrorWrapper {...defaultProps} isLoading={true} />
    );
    
    expect(document.querySelector('.loading-wrapper')).toBeInTheDocument();
    expect(document.querySelector('.loading-content')).toBeInTheDocument();
    expect(document.querySelector('.loading-spinner')).toBeInTheDocument();
    expect(document.querySelector('.loading-text')).toBeInTheDocument();
    
    rerender(
      <LoadingErrorWrapper 
        {...defaultProps} 
        isLoading={false}
        error="Test error"
        onRetry={defaultProps.onRetry}
      />
    );
    
    expect(document.querySelector('.error-wrapper')).toBeInTheDocument();
    expect(document.querySelector('.error-content')).toBeInTheDocument();
    expect(document.querySelector('.error-title')).toBeInTheDocument();
    expect(document.querySelector('.error-message')).toBeInTheDocument();
    expect(document.querySelector('.retry-button')).toBeInTheDocument();
  });

  test('handles multiple retry button clicks', () => {
    const mockOnRetry = jest.fn();
    
    render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Multiple click test"
        onRetry={mockOnRetry}
      />
    );
    
    const retryButton = screen.getByRole('button', { name: /retry/i });
    
    fireEvent.click(retryButton);
    fireEvent.click(retryButton);
    fireEvent.click(retryButton);
    
    expect(mockOnRetry).toHaveBeenCalledTimes(3);
  });

  test('renders with different error message types', () => {
    const { rerender } = render(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Network timeout error"
      />
    );
    
    expect(screen.getByText('Network timeout error')).toBeInTheDocument();
    
    rerender(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="404 - Not Found"
      />
    );
    
    expect(screen.getByText('404 - Not Found')).toBeInTheDocument();
    
    rerender(
      <LoadingErrorWrapper 
        {...defaultProps} 
        error="Authentication failed. Please login again."
      />
    );
    
    expect(screen.getByText('Authentication failed. Please login again.')).toBeInTheDocument();
  });
});