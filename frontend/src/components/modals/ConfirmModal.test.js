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

import ConfirmModal from './ConfirmModal';

describe('ConfirmModal', () => {
  const defaultProps = {
    show: true,
    onHide: jest.fn(),
    onConfirm: jest.fn(),
    title: 'Delete Item',
    message: 'Are you sure you want to delete this item?'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders modal when show is true', () => {
    render(<ConfirmModal {...defaultProps} />);
    
    expect(screen.getByText('Delete Item')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this item?')).toBeInTheDocument();
  });

  test('does not render modal when show is false', () => {
    render(<ConfirmModal {...defaultProps} show={false} />);
    
    expect(screen.queryByText('Delete Item')).not.toBeInTheDocument();
  });

  test('displays item name when provided', () => {
    const props = {
      ...defaultProps,
      itemName: 'Test Game',
      message: 'Are you sure you want to delete'
    };
    
    render(<ConfirmModal {...props} />);
    
    expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
    expect(screen.getByText(/Test Game/)).toBeInTheDocument();
    expect(screen.getByText(/This action can't be undone/)).toBeInTheDocument();
  });

  test('calls onHide when Cancel button is clicked', () => {
    render(<ConfirmModal {...defaultProps} />);
    
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(defaultProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('calls onConfirm when Delete button is clicked', () => {
    render(<ConfirmModal {...defaultProps} />);
    
    const deleteButton = screen.getByText('Delete');
    fireEvent.click(deleteButton);
    
    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  test('renders both Cancel and Delete buttons', () => {
    render(<ConfirmModal {...defaultProps} />);
    
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Delete')).toBeInTheDocument();
  });

  test('truncates long itemName when length > 60', () => {
    const longTitle = 'x'.repeat(65);
    render(<ConfirmModal {...defaultProps} itemName={longTitle} />);
  
    const strong = screen.getByTitle(longTitle);
    expect(strong.textContent).toBe(`"${longTitle.substring(0, 60)}..."`);
  });
  
  test('returns title as is when 40 < length <= 60', () => {
    const title = 'y'.repeat(50);
    render(<ConfirmModal {...defaultProps} itemName={title} />);
  
    const strong = screen.getByTitle(title);
    expect(strong.textContent).toBe(`"${title}"`);
  });  
});