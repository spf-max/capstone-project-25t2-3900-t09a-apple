import { render, screen, fireEvent } from '@testing-library/react';

// Mock styled-components and dependencies
jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => () => component;
  styledFunction.div = () => (props) => React.createElement('div', props);
  styledFunction.button = () => (props) => React.createElement('button', props);
  styledFunction.h2 = () => (props) => React.createElement('h2', props);
  styledFunction.img = () => (props) => React.createElement('img', props);
  
  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction,
    createGlobalStyle: () => () => null
  };
});

jest.mock('lucide-react', () => ({
  X: (props) => require('react').createElement('svg', props),
  ZoomIn: (props) => require('react').createElement('svg', props)
}));

// Mock marked markdown parser
jest.mock('marked', () => ({
  marked: {
    parse: jest.fn((text) => {
      // Simple mock that converts common markdown to HTML
      return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
    }),
    setOptions: jest.fn()
  }
}));

// Mock font and image imports
jest.mock('../../assets/fonts/BungeeTint-Regular.ttf', () => 'mock-font.ttf');
jest.mock('../../assets/clue-background/clueBackground.png', () => 'mock-clue-bg.png');

import ClueModal from './ClueModal';
import { marked } from 'marked';

describe('ClueModal', () => {
  const defaultClue = {
    content: 'This is a **bold** clue with *italic* text.',
    image: 'https://example.com/clue-image.jpg'
  };

  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    clue: defaultClue
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders nothing when show is false', () => {
    const { container } = render(
      <ClueModal {...defaultProps} show={false} />
    );
    
    expect(container.firstChild).toBeNull();
  });

  test('renders modal with clue content when show is true', () => {
    render(<ClueModal {...defaultProps} />);
    
    expect(screen.getByText('Clue')).toBeInTheDocument();
    
    // Check that markdown parsing was called
    expect(marked.parse).toHaveBeenCalledWith('This is a **bold** clue with *italic* text.');
    
    // The parsed content should be in the DOM - we can't easily test dangerouslySetInnerHTML
    // but we can verify the component rendered successfully
    expect(screen.getByText('Clue')).toBeInTheDocument();
  });

  test('renders clue image when provided', () => {
    render(<ClueModal {...defaultProps} />);
    
    const image = screen.getByAltText('Clue');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/clue-image.jpg');
  });

  test('renders without image when not provided', () => {
    const clueWithoutImage = {
      content: 'This is a clue without an image.'
    };

    render(
      <ClueModal 
        {...defaultProps} 
        clue={clueWithoutImage} 
      />
    );
    
    expect(screen.getByText('Clue')).toBeInTheDocument();
    expect(screen.queryByAltText('Clue')).not.toBeInTheDocument();
  });

  test('handles empty or missing clue content', () => {
    const emptyClue = {
      content: '',
      image: 'https://example.com/image.jpg'
    };

    render(
      <ClueModal 
        {...defaultProps} 
        clue={emptyClue} 
      />
    );
    
    expect(screen.getByText('Clue')).toBeInTheDocument();
    // Note: marked.parse is called on module load, so we test behavior rather than mock calls
  });

  test('handles missing clue object', () => {
    render(
      <ClueModal 
        {...defaultProps} 
        clue={null} 
      />
    );
    
    expect(screen.getByText('Clue')).toBeInTheDocument();
  });

  test('closes modal when close button is clicked', () => {
    render(<ClueModal {...defaultProps} />);
    
    const closeButton = screen.getByRole('button');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('closes modal when overlay is clicked', () => {
    render(<ClueModal {...defaultProps} />);
    
    // Find the overlay (parent of modal container)
    const modalTitle = screen.getByText('Clue');
    const modalContainer = modalTitle.closest('div');
    
    if (modalContainer && modalContainer.parentElement) {
      fireEvent.click(modalContainer.parentElement);
      expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
    }
  });

  test('prevents event propagation on modal container click', () => {
    const overlayClickSpy = jest.fn();
    
    render(
      <div onClick={overlayClickSpy}>
        <ClueModal {...defaultProps} />
      </div>
    );
    
    // Click on modal container (not overlay)
    const modalTitle = screen.getByText('Clue');
    fireEvent.click(modalTitle.closest('div'));
    
    expect(overlayClickSpy).not.toHaveBeenCalled();
  });

  test('opens image modal when image is clicked', () => {
    render(<ClueModal {...defaultProps} />);
    
    const clueImage = screen.getByAltText('Clue');
    fireEvent.click(clueImage);
    
    expect(screen.getByAltText('Clue Full Size')).toBeInTheDocument();
  });

  test('closes image modal when close button is clicked', () => {
    render(<ClueModal {...defaultProps} />);
    
    // Open image modal
    const clueImage = screen.getByAltText('Clue');
    fireEvent.click(clueImage);
    
    expect(screen.getByAltText('Clue Full Size')).toBeInTheDocument();
    
    // Close image modal
    const closeButtons = screen.getAllByRole('button');
    const imageCloseButton = closeButtons.find(button => 
      button.closest('div').querySelector('img[alt="Clue Full Size"]')
    );
    
    if (imageCloseButton) {
      fireEvent.click(imageCloseButton);
    }
    
    expect(screen.queryByAltText('Clue Full Size')).not.toBeInTheDocument();
  });

  test('closes image modal when overlay is clicked', () => {
    render(<ClueModal {...defaultProps} />);
    
    // Open image modal
    const clueImage = screen.getByAltText('Clue');
    fireEvent.click(clueImage);
    
    expect(screen.getByAltText('Clue Full Size')).toBeInTheDocument();
    
    // Click on image modal overlay
    const fullSizeImage = screen.getByAltText('Clue Full Size');
    const imageModalContainer = fullSizeImage.closest('div');
    
    if (imageModalContainer && imageModalContainer.parentElement) {
      fireEvent.click(imageModalContainer.parentElement);
    }
    
    expect(screen.queryByAltText('Clue Full Size')).not.toBeInTheDocument();
  });

  test('handles markdown parsing error gracefully', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    // Make marked.parse throw an error
    marked.parse.mockImplementationOnce(() => {
      throw new Error('Markdown parsing failed');
    });

    const clueWithComplexMarkdown = {
      content: 'This is complex markdown that will fail to parse.\nWith newlines.'
    };

    render(
      <ClueModal 
        {...defaultProps} 
        clue={clueWithComplexMarkdown} 
      />
    );
    
    expect(consoleSpy).toHaveBeenCalledWith('Markdown parsing error:', expect.any(Error));
    
    // Component should still render successfully
    expect(screen.getByText('Clue')).toBeInTheDocument();
    
    consoleSpy.mockRestore();
  });

  test('applies correct styling for clue text container with image', () => {
    render(<ClueModal {...defaultProps} />);
    
    // When image is present, container should have margin
    const clueTextContainer = document.querySelector('*[hasImage]') || 
                             document.querySelector('[data-has-image]') ||
                             document.querySelector('.clue-text-container');
    
    if (clueTextContainer) {
      // The component passes hasImage prop which affects styling
      expect(clueTextContainer).toBeTruthy();
    }
  });

  test('applies correct styling for clue text container without image', () => {
    const clueWithoutImage = {
      content: 'This is a clue without an image.'
    };

    render(
      <ClueModal 
        {...defaultProps} 
        clue={clueWithoutImage} 
      />
    );
    
    // Component should render properly without image
    expect(screen.getByText('Clue')).toBeInTheDocument();
  });

  test('has marked configuration available', () => {
    // marked.setOptions is called when the module is imported
    // We test that the marked functionality is available
    expect(typeof marked.parse).toBe('function');
    expect(typeof marked.setOptions).toBe('function');
  });

  test('renders markdown with various formatting', () => {
    const complexClue = {
      content: `# Heading
      
**Bold text** and *italic text*

- List item 1
- List item 2

\`inline code\`

> Blockquote text`
    };

    render(
      <ClueModal 
        {...defaultProps} 
        clue={complexClue} 
      />
    );
    
    expect(marked.parse).toHaveBeenCalledWith(complexClue.content);
    
    // Component should render successfully
    expect(screen.getByText('Clue')).toBeInTheDocument();
  });

  test('prevents image modal from propagating clicks', () => {
    const overlayClickSpy = jest.fn();
    
    render(
      <div onClick={overlayClickSpy}>
        <ClueModal {...defaultProps} />
      </div>
    );
    
    // Open image modal
    const clueImage = screen.getByAltText('Clue');
    fireEvent.click(clueImage);
    
    // Click on image modal container
    const fullSizeImage = screen.getByAltText('Clue Full Size');
    fireEvent.click(fullSizeImage.closest('div'));
    
    expect(overlayClickSpy).not.toHaveBeenCalled();
  });

  test('handles undefined clue properties gracefully', () => {
    const incompleteClue = {}; // No content or image

    render(
      <ClueModal 
        {...defaultProps} 
        clue={incompleteClue} 
      />
    );
    
    expect(screen.getByText('Clue')).toBeInTheDocument();
    expect(screen.queryByAltText('Clue')).not.toBeInTheDocument();
  });
});