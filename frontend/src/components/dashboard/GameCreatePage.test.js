import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// mock lucide-react
jest.mock('lucide-react', () => ({
  ArrowLeft: (props) => <span data-testid="icon-arrow" {...props} />,
  Save: (props) => <span data-testid="icon-save" {...props} />,
  CloudDownload: (props) => <span data-testid="icon-download" {...props} />,
}));

// mock react-toastify
jest.mock('react-toastify', () => {
  const error = jest.fn();
  const api = {
    ToastContainer: (props) => <div data-testid="toast-container" {...props} />,
    toast: { error },
  };
  return api;
});

jest.mock('../library/AssetLibraryModal', () => {
  let lastProps = null;
  const Mock = (props) => {
    lastProps = props;
    if (!props.isOpen) return null;
    return (
      <div data-testid="asset-library-modal">
        <div>Asset Library Modal</div>
        <button onClick={props.onClose}>Close Modal</button>
        <button
          onClick={() =>
            props.onConfirm({
              gameData: props.gameData,
              template: { id: 'template123' },
            })
          }
        >
          Load Template
        </button>
      </div>
    );
  };
  Mock.__getLastProps = () => lastProps;
  return { __esModule: true, default: Mock };
});

import CreateGame from './GameCreatePage';
import { toast } from 'react-toastify';
import AssetLibraryModal from '../library/AssetLibraryModal';

describe('GameCreatePage', () => {
  const setup = (props = {}) => {
    const onBack = jest.fn();
    const onSave = jest.fn();
    render(<CreateGame onBack={onBack} onSave={onSave} {...props} />);
    return { onBack, onSave };
  };

  const fieldsToFill = async () => {
    await userEvent.type(
      screen.getByPlaceholderText(/enter game title/i),
      'Game1'
    );

    const selects = screen.getAllByRole('combobox');
    await userEvent.selectOptions(selects[0], 'chemistry');
    await userEvent.selectOptions(selects[1], 'Medium');

    const numbers = screen.getAllByRole('spinbutton');
    await userEvent.clear(numbers[0]);
    // set time limit
    await userEvent.type(numbers[0], '45');
    await userEvent.clear(numbers[1]);
    // set expected_participants
    await userEvent.type(numbers[1], '40');

    await userEvent.type(
      screen.getByPlaceholderText(/describe your escape room game/i),
      'description123'
    );
  };
  

  test('render game create page', () => {
    setup();
    expect(screen.getByText(/back to games/i)).toBeInTheDocument();
    expect(screen.getByText(/create new game/i)).toBeInTheDocument();
    expect(screen.getByText(/game information/i)).toBeInTheDocument();
    expect(screen.getByText(/game description/i)).toBeInTheDocument();
    expect(screen.getByText(/continue/i)).toBeInTheDocument();
    expect(screen.getByText(/load template/i)).toBeInTheDocument();
    expect(screen.getByText(/cancel/i)).toBeInTheDocument();
    expect(screen.getByTestId('toast-container')).toBeInTheDocument();
    expect(screen.getByTestId('icon-arrow')).toBeInTheDocument();
    expect(screen.getByTestId('icon-save')).toBeInTheDocument();
    expect(screen.getByTestId('icon-download')).toBeInTheDocument();
  });

  test('handle back to all games view', async () => {
    const { onBack } = setup();
    await userEvent.click(screen.getByText(/back to games/i));
    await userEvent.click(screen.getByText(/^cancel$/i));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  test('handle missing fields', async () => {
    setup();
    await userEvent.click(screen.getByText(/continue/i));
    expect(toast.error).toHaveBeenCalledWith('Please fill in all fields');
  });

  test('handle game info onSave', async () => {
    const { onSave } = setup();
    await fieldsToFill();
    await userEvent.click(screen.getByText(/continue/i));

    expect(onSave).toHaveBeenCalledTimes(1);
    const data = onSave.mock.calls[0][0];

    expect(data).toMatchObject({
      title: 'Game1',
      description: 'description123',
      category: 'chemistry',
      level: 'Medium',
    });
    expect(data.time_limit).toBe(45);
    expect(data.expected_participants).toBe(40);
  });

  test('handle loading template with missing fields', async () => {
    setup();
    await userEvent.type(
      screen.getByPlaceholderText(/enter game title/i),
      'game2'
    );
    await userEvent.click(screen.getByText(/load template/i));
    expect(toast.error).toHaveBeenCalledWith(
      'Please complete all fields before loading a game template.'
    );
  });

  test('handle loading template with all fields filled', async () => {
    const { onSave } = setup();
    await fieldsToFill();

    await userEvent.click(screen.getByText(/load template/i));
    const libraryModal = await screen.findByTestId('asset-library-modal');
    expect(libraryModal).toBeInTheDocument();

    await userEvent.click(within(libraryModal).getByText(/Load template/i));
    expect(onSave).toHaveBeenCalledTimes(1);

    const data = onSave.mock.calls[0][0];
    expect(data).toHaveProperty('templateId', 'template123');

    const lastProps = AssetLibraryModal.__getLastProps();
    expect(lastProps).toBeTruthy();
    expect(lastProps.title).toBe('Select a Game Template');
    expect(lastProps.gameData).toMatchObject({
      title: 'Game1',
      description: 'description123',
      category: 'chemistry',
      level: 'Medium',
      time_limit: 45,
    });

    await userEvent.click(within(libraryModal).getByText(/close modal/i));
    expect(screen.queryByTestId('asset-library-modal')).not.toBeInTheDocument();
  });
});
