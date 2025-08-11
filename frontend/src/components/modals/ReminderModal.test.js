import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

jest.mock('styled-components', () => {
  const React = require('react');
  const styled = (Comp) => () => (props) => React.createElement(Comp, props, props.children);

  styled.div = () => (props) => React.createElement('div', props, props.children);
  styled.span = () => (props) => React.createElement('span', props, props.children);
  styled.h1 = () => (props) => React.createElement('h1', props, props.children);
  styled.button = () => (props) => React.createElement('button', props, props.children);
  return { __esModule: true, default: styled };
});

jest.mock('react-bootstrap', () => {
  const React = require('react');

  const Modal = Object.assign(
    ({ show, children, onHide, ...rest }) =>
      show
        ? React.createElement('div', { 'data-testid': 'modal', ...rest }, children)
        : null,
    {
      Header: ({ children, closeButton, onHide }) =>
        React.createElement(
          'div',
          { 'data-testid': 'modal-header' },
          children,
          closeButton &&
            React.createElement(
              'button',
              { 'data-testid': 'modal-close', onClick: onHide },
              '×'
            )
        ),
      Title: ({ children }) =>
        React.createElement('h4', { 'data-testid': 'modal-title' }, children),
      Body: ({ children }) =>
        React.createElement('div', { 'data-testid': 'modal-body' }, children),
      Footer: ({ children }) =>
        React.createElement('div', { 'data-testid': 'modal-footer' }, children),
    }
  );

  const Button = ({ children, onClick, ...rest }) =>
    React.createElement('button', { onClick, ...rest }, children);

  return { Modal, Button };
});

jest.mock('lucide-react', () => ({
  Bell: (props) => require('react').createElement('svg', { 'data-testid': 'bell-icon', ...props }),
}));


import ReminderModal from './ReminderModal';

describe('ReminderModal', () => {
  const baseProps = {
    show: true,
    onHide: jest.fn(),
    onConfirm: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('render with default title and body', () => {
    render(<ReminderModal {...baseProps} />);

    expect(screen.getByTestId('modal')).toBeInTheDocument();
    expect(screen.getByTestId('modal-title')).toHaveTextContent('Heads up');
    expect(screen.getByTestId('bell-icon')).toBeInTheDocument();

    expect(
      screen.getByText("Escape hotspots are required for players to finish the game.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Make sure you've added one before saving.")
    ).toBeInTheDocument();

    expect(screen.getByText('Got it!')).toBeInTheDocument();
    expect(screen.getByText('Remind me later')).toBeInTheDocument();
  });

  test('render custom title', () => {
    render(<ReminderModal {...baseProps} title="Notice" />);
    expect(screen.getByTestId('modal-title')).toHaveTextContent('Notice');
  });

  test('call onHide when clicking "Got it!"', () => {
    render(<ReminderModal {...baseProps} />);
    fireEvent.click(screen.getByText('Got it!'));
    expect(baseProps.onHide).toHaveBeenCalledTimes(1);
  });

  test('call onConfirm when clicking "Remind me later"', () => {
    render(<ReminderModal {...baseProps} />);
    fireEvent.click(screen.getByText('Remind me later'));
    expect(baseProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  test('does not render when show is false', () => {
    render(<ReminderModal {...baseProps} show={false} />);
    expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
  });
});
