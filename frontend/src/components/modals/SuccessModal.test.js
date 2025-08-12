import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

// Mock styled-components
jest.mock('styled-components', () => {
  return {
    __esModule: true,
    default: (component) => () => component
  };
});

// Mock react-bootstrap components
jest.mock('react-bootstrap', () => {
  const React = require('react');
  const Modal = ({ show, children }) => show ? React.createElement('div', { 'data-testid': 'modal' }, children) : null;
  Modal.Header = ({ children }) => React.createElement('div', {}, children);
  Modal.Title = ({ children }) => React.createElement('h4', {}, children);
  Modal.Body = ({ children, ...props }) => React.createElement('div', props, children);
  Modal.Footer = ({ children, ...props }) => React.createElement('div', props, children);
  
  return {
    Modal,
    Button: (props) => React.createElement('button', props)
  };
});

import SuccessModal from './SuccessModal';

describe('SuccessModal', () => {
  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    title: 'Success!',
    message: 'Operation completed successfully.'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal when show is true', () => {
    render(<SuccessModal {...defaultProps} />);
    
    expect(screen.getByText('Success!')).toBeInTheDocument();
    expect(screen.getByText('Operation completed successfully.')).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    render(<SuccessModal {...defaultProps} show={false} />);
    
    expect(screen.queryByText('Success!')).not.toBeInTheDocument();
  });

  test('displays the provided title', () => {
    const props = {
      ...defaultProps,
      title: 'Game Created Successfully!'
    };
    
    render(<SuccessModal {...props} />);
    
    expect(screen.getByText('Game Created Successfully!')).toBeInTheDocument();
  });

  test('displays the provided message', () => {
    const props = {
      ...defaultProps,
      message: 'Your game has been saved and is now available to play.'
    };
    
    render(<SuccessModal {...props} />);
    
    expect(screen.getByText('Your game has been saved and is now available to play.')).toBeInTheDocument();
  });

  test('calls onHide when Close button is clicked', () => {
    render(<SuccessModal {...defaultProps} />);
    
    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('renders Close button', () => {
    render(<SuccessModal {...defaultProps} />);
    
    expect(screen.getByText('Close')).toBeInTheDocument();
  });

  test('handles empty title gracefully', () => {
    const props = {
      ...defaultProps,
      title: ''
    };
    
    render(<SuccessModal {...props} />);
    
    expect(screen.getByText('Operation completed successfully.')).toBeInTheDocument();
    expect(screen.getByText('Close')).toBeInTheDocument();
  });

  test('handles empty message gracefully', () => {
    const props = {
      ...defaultProps,
      message: ''
    };
    
    render(<SuccessModal {...props} />);
    
    expect(screen.getByText('Success!')).toBeInTheDocument();
    expect(screen.getByText('Close')).toBeInTheDocument();
  });
});