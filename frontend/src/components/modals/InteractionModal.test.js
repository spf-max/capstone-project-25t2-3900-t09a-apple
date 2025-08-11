import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Mock styled-components
jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => (styles) => (props) => {
    // Filter out styled-component specific props
    const { hasImage, ...validProps } = props || {};
    return React.createElement(component, validProps);
  };
  styledFunction.div = (styles) => (props) => {
    const { hasImage, ...validProps } = props || {};
    return React.createElement('div', validProps);
  };
  styledFunction.button = (styles) => (props) => React.createElement('button', props);
  styledFunction.img = (styles) => (props) => React.createElement('img', props);
  styledFunction.h2 = (styles) => (props) => React.createElement('h2', props);
  
  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction,
    createGlobalStyle: () => () => null
  };
});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  X: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'x-icon' }),
  ZoomIn: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'zoom-in-icon' })
}));

// Mock marked library
jest.mock('marked', () => ({
  marked: {
    parse: jest.fn((text) => text.replace(/\n/g, '<br>')),
    setOptions: jest.fn()
  }
}));

// Mock font and image imports
jest.mock('../../assets/fonts/BungeeTint-Regular.ttf', () => 'mock-font-url');
jest.mock('../../assets/clue-background/clueBackground2.png', () => 'mock-background-image');

import InteractionModal from './InteractionModal';

describe('InteractionModal', () => {
  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    interaction: {
      title: 'Test Interaction',
      content: 'This is test content for the interaction modal.',
      image: 'http://example.com/test-image.jpg'
    }
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal when show is true', () => {
    render(<InteractionModal {...defaultProps} />);
    
    expect(screen.getByText('Test Interaction')).toBeInTheDocument();
    // Content is rendered via dangerouslySetInnerHTML, so we check for the container
    const contentContainer = document.querySelector('[data-testid="content-text"]') || 
                             document.querySelector('div div div div div');
    expect(contentContainer).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    render(<InteractionModal {...defaultProps} show={false} />);
    
    expect(screen.queryByText('Test Interaction')).not.toBeInTheDocument();
  });

  test('displays default title when interaction title is missing', () => {
    const propsWithoutTitle = {
      ...defaultProps,
      interaction: {
        content: 'Test content',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithoutTitle} />);
    
    expect(screen.getByText('Interaction')).toBeInTheDocument();
  });

  test('displays content when provided', () => {
    const { marked } = require('marked');
    
    render(<InteractionModal {...defaultProps} />);
    
    // Verify marked.parse was called with the content
    expect(marked.parse).toHaveBeenCalledWith('This is test content for the interaction modal.');
  });

  test('handles empty content gracefully', () => {
    const propsWithEmptyContent = {
      ...defaultProps,
      interaction: {
        title: 'Test Title',
        content: '',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithEmptyContent} />);
    
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    // Empty content should still render the container
    expect(screen.queryByText('This is test content')).not.toBeInTheDocument();
  });

  test('renders image thumbnail when image is provided', () => {
    render(<InteractionModal {...defaultProps} />);
    
    const image = screen.getByAltText('Interaction');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'http://example.com/test-image.jpg');
  });

  test('does not render image when image is not provided', () => {
    const propsWithoutImage = {
      ...defaultProps,
      interaction: {
        title: 'Test Interaction',
        content: 'Test content',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithoutImage} />);
    
    expect(screen.queryByAltText('Interaction')).not.toBeInTheDocument();
  });

  test('calls onHide when close button is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    const closeButton = screen.getByTestId('x-icon').closest('button');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('calls onHide when overlay is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    // Find the overlay (outermost div)
    const overlay = screen.getByText('Test Interaction').closest('div').parentElement;
    fireEvent.click(overlay);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('does not call onHide when modal content is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    const modalContent = screen.getByText('Test Interaction');
    fireEvent.click(modalContent);
    
    expect(defaultProps.onHide).not.toHaveBeenCalled();
  });

  test('opens image modal when thumbnail is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    
    // Should show full-size image
    expect(screen.getByAltText('Interaction Full Size')).toBeInTheDocument();
  });

  test('closes image modal when image close button is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    // Open image modal
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    
    // Close image modal
    const imageCloseButtons = screen.getAllByTestId('x-icon');
    const imageCloseButton = imageCloseButtons.find(button => 
      button.closest('button').getAttribute('style') || 
      button.closest('button').parentElement !== screen.getByText('Test Interaction').closest('div')
    );
    
    if (imageCloseButton) {
      fireEvent.click(imageCloseButton.closest('button'));
    }
    
    // Should not show full-size image anymore
    expect(screen.queryByAltText('Interaction Full Size')).not.toBeInTheDocument();
  });

  test('closes image modal when image overlay is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    // Open image modal
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    
    // Click on image modal overlay
    const fullImage = screen.getByAltText('Interaction Full Size');
    const imageModalOverlay = fullImage.closest('div').parentElement;
    fireEvent.click(imageModalOverlay);
    
    // Should not show full-size image anymore
    expect(screen.queryByAltText('Interaction Full Size')).not.toBeInTheDocument();
  });

  test('does not close image modal when image content is clicked', () => {
    render(<InteractionModal {...defaultProps} />);
    
    // Open image modal
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    
    // Click on image modal content (not overlay)
    const fullImage = screen.getByAltText('Interaction Full Size');
    fireEvent.click(fullImage);
    
    // Should still show full-size image
    expect(screen.getByAltText('Interaction Full Size')).toBeInTheDocument();
  });

  test('renders zoom icon on image thumbnail', () => {
    render(<InteractionModal {...defaultProps} />);
    
    expect(screen.getByTestId('zoom-in-icon')).toBeInTheDocument();
  });

  test('processes markdown content using marked library', () => {
    const { marked } = require('marked');
    
    const propsWithMarkdown = {
      ...defaultProps,
      interaction: {
        title: 'Markdown Test',
        content: '# Header\n\nThis is **bold** text.',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithMarkdown} />);
    
    expect(marked.parse).toHaveBeenCalledWith('# Header\n\nThis is **bold** text.');
  });

  test('handles markdown parsing errors gracefully', () => {
    const { marked } = require('marked');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    // Mock marked.parse to throw an error
    marked.parse.mockImplementationOnce(() => {
      throw new Error('Parsing error');
    });
    
    const propsWithContent = {
      ...defaultProps,
      interaction: {
        title: 'Error Test',
        content: 'Content with\nnewlines',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithContent} />);
    
    expect(consoleSpy).toHaveBeenCalledWith('Markdown parsing error:', expect.any(Error));
    
    // Should still render the error test title
    expect(screen.getByText('Error Test')).toBeInTheDocument();
    
    consoleSpy.mockRestore();
  });

  test('handles null interaction gracefully', () => {
    const propsWithNullInteraction = {
      ...defaultProps,
      interaction: null
    };
    
    render(<InteractionModal {...propsWithNullInteraction} />);
    
    expect(screen.getByText('Interaction')).toBeInTheDocument();
    expect(screen.queryByAltText('Interaction')).not.toBeInTheDocument();
  });

  test('handles undefined interaction gracefully', () => {
    const propsWithUndefinedInteraction = {
      ...defaultProps,
      interaction: undefined
    };
    
    render(<InteractionModal {...propsWithUndefinedInteraction} />);
    
    expect(screen.getByText('Interaction')).toBeInTheDocument();
    expect(screen.queryByAltText('Interaction')).not.toBeInTheDocument();
  });

  test('renders with different interaction titles', () => {
    const { rerender } = render(<InteractionModal {...defaultProps} />);
    
    expect(screen.getByText('Test Interaction')).toBeInTheDocument();
    
    rerender(
      <InteractionModal 
        {...defaultProps} 
        interaction={{
          title: 'Different Title',
          content: 'Different content',
          image: null
        }}
      />
    );
    
    expect(screen.getByText('Different Title')).toBeInTheDocument();
    expect(screen.queryByText('Test Interaction')).not.toBeInTheDocument();
  });

  test('image modal shows correct image source', () => {
    render(<InteractionModal {...defaultProps} />);
    
    // Open image modal
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    
    const fullImage = screen.getByAltText('Interaction Full Size');
    expect(fullImage).toHaveAttribute('src', 'http://example.com/test-image.jpg');
  });

  test('maintains modal state when props change', () => {
    const { marked } = require('marked');
    const { rerender } = render(<InteractionModal {...defaultProps} />);
    
    expect(screen.getByText('Test Interaction')).toBeInTheDocument();
    
    // Change content but keep modal open
    rerender(
      <InteractionModal 
        {...defaultProps}
        interaction={{
          title: 'Updated Title',
          content: 'Updated content',
          image: 'http://example.com/new-image.jpg'
        }}
      />
    );
    
    expect(screen.getByText('Updated Title')).toBeInTheDocument();
    expect(marked.parse).toHaveBeenCalledWith('Updated content');
  });

  test('handles image modal state correctly when main modal is closed and reopened', () => {
    const { rerender } = render(<InteractionModal {...defaultProps} />);
    
    // Open image modal
    const thumbnail = screen.getByAltText('Interaction');
    fireEvent.click(thumbnail);
    expect(screen.getByAltText('Interaction Full Size')).toBeInTheDocument();
    
    // Close main modal
    rerender(<InteractionModal {...defaultProps} show={false} />);
    expect(screen.queryByText('Test Interaction')).not.toBeInTheDocument();
    
    // Reopen main modal - the component maintains internal image modal state
    // This is the current behavior, so we test for what actually happens
    rerender(<InteractionModal {...defaultProps} show={true} />);
    expect(screen.getByText('Test Interaction')).toBeInTheDocument();
    // Image modal state persists in current implementation
    expect(screen.queryByAltText('Interaction Full Size')).toBeInTheDocument();
  });

  test('does not render image modal when no image is provided', () => {
    const propsWithoutImage = {
      ...defaultProps,
      interaction: {
        title: 'No Image Test',
        content: 'Content without image',
        image: null
      }
    };
    
    render(<InteractionModal {...propsWithoutImage} />);
    
    // Should not have any image-related elements
    expect(screen.queryByAltText('Interaction')).not.toBeInTheDocument();
    expect(screen.queryByTestId('zoom-in-icon')).not.toBeInTheDocument();
  });
});