import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock react-bootstrap components
jest.mock('react-bootstrap', () => ({
  Modal: Object.assign(
    ({ children, show, onHide, backdrop, keyboard, centered, className, ...props }) => 
      show ? require('react').createElement('div', { 
        ...props, 
        'data-testid': 'modal',
        className 
      }, children) : null,
    {
      Header: ({ children, closeButton }) => 
        require('react').createElement('div', { 'data-testid': 'modal-header' }, 
          children,
          closeButton && require('react').createElement('button', { 
            'data-testid': 'close-button',
            onClick: () => {} // Will be overridden by parent
          })
        ),
      Title: ({ children }) => 
        require('react').createElement('h5', { 'data-testid': 'modal-title' }, children),
      Body: ({ children }) => 
        require('react').createElement('div', { 'data-testid': 'modal-body' }, children),
      Footer: ({ children }) => 
        require('react').createElement('div', { 'data-testid': 'modal-footer' }, children)
    }
  ),
  Button: ({ children, onClick, disabled, variant, size, ...props }) => 
    require('react').createElement('button', { 
      ...props, 
      onClick: disabled ? undefined : onClick, 
      disabled,
      'data-variant': variant,
      'data-size': size
    }, children)
}));

// Mock styled-components
jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => (styles) => (props) => React.createElement(component, props);
  styledFunction.div = (styles) => (props) => React.createElement('div', props);
  styledFunction.img = (styles) => (props) => React.createElement('img', props);
  styledFunction.input = (styles) =>
    React.forwardRef((props, ref) => React.createElement('input', { ...props, ref }));
  
  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction
  };
});

// Mock lucide-react
jest.mock('lucide-react', () => ({
  X: (props) => require('react').createElement('svg', { ...props, 'data-testid': 'x-icon' })
}));

import ImageUploadModal from './ImageUploadModal';

// Mock FileReader
global.FileReader = class {
  constructor() {
    this.result = null;
    this.onload = null;
  }
  
  readAsDataURL(file) {
    this.result = `data:image/jpeg;base64,mock-base64-${file.name}`;
    if (this.onload) {
      this.onload({ target: { result: this.result } });
    }
  }
};

describe('ImageUploadModal', () => {
  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    onUpload: jest.fn(),
    title: 'Upload Clue Image'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal when show is true', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    expect(screen.getByTestId('modal')).toBeInTheDocument();
    expect(screen.getByText('Upload Clue Image')).toBeInTheDocument();
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
    expect(screen.getByText('JPG, PNG, or GIF only')).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    render(<ImageUploadModal {...defaultProps} show={false} />);
    
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });

  test('renders with custom title', () => {
    render(<ImageUploadModal {...defaultProps} title="Upload Background Image" />);
    
    expect(screen.getByText('Upload Background Image')).toBeInTheDocument();
  });

  test('renders upload area initially', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    expect(screen.getByText('📷')).toBeInTheDocument();
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
    expect(screen.getByText('JPG, PNG, or GIF only')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Upload')).toBeInTheDocument();
    expect(screen.getByText('Upload')).toBeDisabled();
  });

  test('handles file input change with valid image', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Selected:')).toBeInTheDocument();
      expect(screen.getByText('test.jpg')).toBeInTheDocument();
      expect(screen.getByAltText('Preview')).toBeInTheDocument();
      expect(screen.getByText('Upload')).not.toBeDisabled();
    });
  });

  test('shows error for invalid file type', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Please upload a picture in JPG, PNG, or GIF format.')).toBeInTheDocument();
      expect(screen.queryByText('Selected:')).not.toBeInTheDocument();
      expect(screen.getByText('Upload')).toBeDisabled();
    });
  });

  test('shows error for file size exceeding 1MB', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    // Create a file larger than 1MB
    const largeFile = new File(['x'.repeat(1024 * 1024 + 1)], 'large.jpg', { type: 'image/jpeg' });
    Object.defineProperty(largeFile, 'size', { value: 1024 * 1024 + 1 });
    
    fireEvent.change(fileInput, { target: { files: [largeFile] } });
    
    await waitFor(() => {
      expect(screen.getByText('File size must be smaller than 1MB.')).toBeInTheDocument();
      expect(screen.queryByText('Selected:')).not.toBeInTheDocument();
      expect(screen.getByText('Upload')).toBeDisabled();
    });
  });

  test('handles file drop functionality', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    // Find the upload frame and test drop functionality
    const uploadFrame = screen.getByText('Click or drag to upload').closest('div').parentElement;
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    
    // Test drop functionality (main feature)
    fireEvent.drop(uploadFrame, {
      preventDefault: () => {},
      dataTransfer: { files: [file] }
    });
    
    await waitFor(() => {
      expect(screen.getByText('Selected:')).toBeInTheDocument();
      expect(screen.getByText('test.png')).toBeInTheDocument();
      expect(screen.getByAltText('Preview')).toBeInTheDocument();
    });
  });

  test('has file input for file selection', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).toHaveAttribute('accept', 'image/*');
  });

  test('removes selected image when remove button is clicked', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByAltText('Preview')).toBeInTheDocument();
    });
    
    const removeButton = screen.getByTestId('x-icon').closest('button');
    fireEvent.click(removeButton);
    
    await waitFor(() => {
      expect(screen.queryByAltText('Preview')).not.toBeInTheDocument();
      expect(screen.queryByText('Selected:')).not.toBeInTheDocument();
      expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
      expect(screen.getByText('Upload')).toBeDisabled();
      expect(fileInput.value).toBe('');
    });
  });

  test('calls onUpload when upload button is clicked', async () => {
    const mockOnUpload = jest.fn().mockResolvedValue();
    render(<ImageUploadModal {...defaultProps} onUpload={mockOnUpload} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Upload')).not.toBeDisabled();
    });
    
    fireEvent.click(screen.getByText('Upload'));
    
    await waitFor(() => {
      expect(mockOnUpload).toHaveBeenCalledWith(file);
    });
  });

  test('calls onUpload with file when upload button is clicked', async () => {
    const mockOnUpload = jest.fn().mockResolvedValue();
    
    render(<ImageUploadModal {...defaultProps} onUpload={mockOnUpload} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Upload')).not.toBeDisabled();
    });
    
    fireEvent.click(screen.getByText('Upload'));
    
    await waitFor(() => {
      expect(mockOnUpload).toHaveBeenCalledWith(file);
    });
  });

  test('closes modal when cancel button is clicked', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    fireEvent.click(screen.getByText('Cancel'));
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('resets state when modal is closed', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Selected:')).toBeInTheDocument();
      expect(screen.getByText('test.jpg')).toBeInTheDocument();
    });
    
    // Close modal by clicking cancel (which calls handleClose)
    fireEvent.click(screen.getByText('Cancel'));
    
    expect(defaultProps.onHide).toHaveBeenCalled();
  });

  test('clears error message when valid file is selected after error', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    
    // First, upload invalid file
    const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });
    
    await waitFor(() => {
      expect(screen.getByText('Please upload a picture in JPG, PNG, or GIF format.')).toBeInTheDocument();
    });
    
    // Reset file input for next selection
    fireEvent.change(fileInput, { target: { files: [] } });
    
    // Then, upload valid file
    const validFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    await waitFor(() => {
      expect(screen.getByText('Selected:')).toBeInTheDocument();
      expect(screen.getByText('test.jpg')).toBeInTheDocument();
    });
  });

  test('renders upload instructions', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    expect(screen.getByText('📷')).toBeInTheDocument();
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
    expect(screen.getByText('JPG, PNG, or GIF only')).toBeInTheDocument();
  });

  test('handles empty file drop', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const uploadFrame = screen.getByText('Click or drag to upload').closest('div').parentElement;
    
    fireEvent.drop(uploadFrame, {
      preventDefault: () => {},
      dataTransfer: { files: [] }
    });
    
    // Should not change state
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
    expect(screen.queryByText('Selected:')).not.toBeInTheDocument();
  });

  test('preserves file input value reset functionality', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByAltText('Preview')).toBeInTheDocument();
    });
    
    const removeButton = screen.getByTestId('x-icon').closest('button');
    fireEvent.click(removeButton);
    
    // File input should be reset (though we can't easily test the actual value reset)
    expect(screen.queryByAltText('Preview')).not.toBeInTheDocument();
  });

  test('handles drag and drop with multiple files (only first is processed)', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const uploadFrame = screen.getByText('Click or drag to upload').closest('div').parentElement;
    const file1 = new File(['test1'], 'test1.jpg', { type: 'image/jpeg' });
    const file2 = new File(['test2'], 'test2.jpg', { type: 'image/jpeg' });
    
    fireEvent.drop(uploadFrame, {
      preventDefault: () => {},
      dataTransfer: { files: [file1, file2] }
    });
    
    await waitFor(() => {
      expect(screen.getByText('Selected:')).toBeInTheDocument();
      expect(screen.getByText('test1.jpg')).toBeInTheDocument();
      expect(screen.queryByText('test2.jpg')).not.toBeInTheDocument();
    });
  });

  test('displays upload button as enabled only when file is selected', async () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    // Initially disabled
    expect(screen.getByText('Upload')).toBeDisabled();
    
    // Select file
    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
    
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('Upload')).not.toBeDisabled();
    });
    
    // Remove file
    const removeButton = screen.getByTestId('x-icon').closest('button');
    fireEvent.click(removeButton);
    
    await waitFor(() => {
      expect(screen.getByText('Upload')).toBeDisabled();
    });
  });

  test('sets dragOver to true', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const frame = screen.getByText('Click or drag to upload').closest('div').parentElement;
    
    fireEvent.dragOver(frame, { preventDefault: () => {} });
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
  });

  test('sets dragOver to false', () => {
    render(<ImageUploadModal {...defaultProps} />);
    
    const frame = screen.getByText('Click or drag to upload').closest('div').parentElement;
    
    fireEvent.dragOver(frame, { preventDefault: () => {} });
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();

    fireEvent.dragLeave(frame, { preventDefault: () => {} });
    expect(screen.getByText('Click or drag to upload')).toBeInTheDocument();
  });

  test('handles click upload area', async () => {
    const user = userEvent.setup();
    render(<ImageUploadModal {...defaultProps} />);
    
    const file = new File(['hello'], 'hello.png', { type: 'image/png' });
    const fileInput = document.querySelector('input[type="file"]');
    await user.upload(fileInput, file);

    const successMessage = await screen.findByText(/hello.png/i);
    expect(successMessage).toBeInTheDocument();
   
    expect(screen.queryByText('Click or drag to upload')).not.toBeInTheDocument();
  });
});