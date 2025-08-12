import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import AssetLibraryModal from './AssetLibraryModal';
import userEvent from '@testing-library/user-event';

// mock API
jest.mock('../../utils/api', () => ({
  get: jest.fn(),
  delete: jest.fn(),
}));
const api = require('../../utils/api');

// mock ConfirmModal
jest.mock('../modals/ConfirmModal', () => {
  return function ConfirmModalMock({ show, onHide, onConfirm, title, message, itemName }) {
    if (!show) return null;
    return (
      <div data-testid="confirm-modal">
        <div data-testid="confirm-title">{title}</div>
        <div data-testid="confirm-message">{message}</div>
        <div data-testid="confirm-item">{itemName}</div>
        <button data-testid="confirm-yes" onClick={onConfirm}>Yes</button>
        <button data-testid="confirm-no" onClick={onHide}>No</button>
      </div>
    );
  };
});

// Mock react-toastify
jest.mock('react-toastify', () => {
  const toast = {
    success: jest.fn(),
    error: jest.fn(),
  };
  const ToastContainer = (props) => <div data-testid="toast-container" />;
  return { toast, ToastContainer };
});
import { toast } from 'react-toastify';

const templateData = [
  {
    id: 1,
    name: 'game1',
    category: 'Chemistry',
    level: 'Easy',
    time_limit: 15,
    description: 'description1',
    backgrounds: [
      { hotspots: [{ type: 'puzzle' }] },
      { hotspots: [{ type: 'puzzle' }] },
    ],
  },
  {
    id: 2,
    name: 'game2',
    category: 'Statistics',
    level: 'Hard',
    time_limit: 30,
    description: '',
    backgrounds: [{ hotspots: [] }],
  },
];

const emptyLibrary = [];

const renderModal = (props = {}) =>
  render(
    <AssetLibraryModal
      isOpen
      onClose={jest.fn()}
      onConfirm={jest.fn()}
      title="Asset Library"
      gameData={{ foo: 'bar' }}
      {...props}
    />
  );

beforeEach(() => {
  jest.clearAllMocks();
});

describe('AssetLibraryModal', () => {
  test('returns null when isOpen is false', () => {
    const { container } = render(
      <AssetLibraryModal isOpen={false} onClose={jest.fn()} onConfirm={jest.fn()} title="t" gameData={{}} />
    );
    expect(container.firstChild).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  test('fetches templates successfully', async () => {
    api.get.mockResolvedValueOnce(templateData);

    renderModal();

    expect(await screen.findByText('Asset Library')).toBeInTheDocument();
    expect(await screen.findByText(/Showing 2 of 2 templates/i)).toBeInTheDocument();
    expect(screen.getByText('game1')).toBeInTheDocument();
    expect(screen.getByText('game2')).toBeInTheDocument();
  });

  test('failed to fetch templates and show "No templates found."', async () => {
    api.get.mockRejectedValueOnce(new Error('down'));

    renderModal();

    expect(await screen.findByText(/No templates found\./i)).toBeInTheDocument();
    expect(screen.getByText(/Showing 0 of 0 templates/i)).toBeInTheDocument();
  });

  test('filter by category and difficulty', async () => {
    api.get.mockResolvedValueOnce(templateData);
  
    renderModal();
    await screen.findByText('game1');
    const allDropdowns = screen.getAllByRole('combobox');

    const catSelect = allDropdowns[0];
    const diffSelect = allDropdowns[1];

    // filter by category
    userEvent.selectOptions(catSelect, 'chemistry');
    expect(await screen.findByText(/Showing 1 of 2 templates/i)).toBeInTheDocument();
    expect(screen.getByText('game1')).toBeInTheDocument();
    expect(screen.queryByText('game2')).not.toBeInTheDocument();
  
    // filter by difficulty
    userEvent.selectOptions(diffSelect, 'hard');
    expect(await screen.findByText(/No templates match your current filters\./i)).toBeInTheDocument();
  
    // back to all
    userEvent.selectOptions(catSelect, 'all');
    userEvent.selectOptions(diffSelect, 'all');
    expect(await screen.findByText(/Showing 2 of 2 templates/i)).toBeInTheDocument();
  });

  test('handle expanding templates details', async () => {
    api.get.mockResolvedValueOnce(templateData);
    const user = userEvent.setup();
  
    renderModal();
    const card = await screen.findByText('game1');
  
    await user.click(card.closest('div'));

    const scenesLabel = await screen.findByText(/Scenes:/i);
    const scenesNum = scenesLabel.closest('.detail-row');
    expect(within(scenesNum).getByText('2')).toBeInTheDocument();
  
    const puzzlesLabel = screen.getByText(/Puzzles:/i);
    const puzzlesNum = puzzlesLabel.closest('.detail-row');
    expect(within(puzzlesNum).getByText('2')).toBeInTheDocument();

    expect(screen.getByText('Load Template')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();

    fireEvent.click(card);
    await waitFor(() => {
      expect(screen.queryByText(/Time Limit:/i)).not.toBeInTheDocument();
    });
  });

  test('handle loading Template', async () => {
    api.get.mockResolvedValueOnce(templateData);

    const onConfirm = jest.fn();
    const onClose = jest.fn();
    renderModal({ onConfirm, onClose, gameData: { g: 1 } });
    await screen.findByText('game1');

    fireEvent.click(screen.getByText('game1'));
    fireEvent.click(screen.getByText('Load Template'));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
      const arg = onConfirm.mock.calls[0][0];
      expect(arg).toEqual({ gameData: { g: 1 }, template: templateData[0] });
    });

    await waitFor(() => {
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.queryByText('Load Template')).not.toBeInTheDocument();
    });
    expect(onClose).toHaveBeenCalled();
  });

  test('close modal by clicking closeButtons', async () => {
    api.get.mockResolvedValueOnce(templateData);

    const onClose = jest.fn();
    const { unmount } = renderModal({ onClose });
    await screen.findByText('game1');

    fireEvent.click(screen.getByText('game1'));
    expect(screen.getByText('Load Template')).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button').filter(btn => btn.textContent === '' || btn.textContent === undefined);
    fireEvent.click(closeButtons[0]);

    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    onClose.mockClear();
    api.get.mockResolvedValueOnce(templateData);
    const { container: container2 } = renderModal({ onClose });
    await screen.findByText('game1');

    const cancel = within(container2).getByText('Cancel');
    fireEvent.click(cancel);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('handle deleting template success', async () => {
    api.get.mockResolvedValueOnce(templateData);
    api.delete.mockResolvedValueOnce({ ok: true });

    renderModal();
    await screen.findByText('game1');

    const deleteButtons = screen.getAllByRole('button').filter(btn => {
      return btn.textContent === '';
    });

    const card = screen.getByText('game1').closest('div');
    const handleDelete = deleteButtons.find(btn => card.contains(btn));
    fireEvent.click(handleDelete);

    expect(await screen.findByTestId('confirm-modal')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-item').textContent).toBe('game1');

    fireEvent.click(screen.getByTestId('confirm-yes'));

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/game-templates/1');
      expect(toast.success).toHaveBeenCalled();
      expect(screen.getByText(/Showing 1 of 1 templates/i)).toBeInTheDocument();
      expect(screen.queryByText('game1')).not.toBeInTheDocument();
    });
  });

  test('failed to delete templates', async () => {
    api.get.mockResolvedValueOnce(templateData);
    api.delete.mockRejectedValueOnce(new Error('nope'));

    renderModal();

    const game1CardHeading = (await screen.findAllByRole('heading', { name: 'game1' }))[0];
    const deleteButton = within(game1CardHeading.closest('div')).getByRole('button');
    fireEvent.click(deleteButton);

    const confirmButton = await screen.findByTestId('confirm-yes');
    fireEvent.click(confirmButton);

    await waitFor(() => {
        expect(api.delete).toHaveBeenCalledWith('/game-templates/1');
        expect(toast.error).toHaveBeenCalled();
    });
    const originalItemHeading = screen.getByRole('heading', { level: 4, name: 'game1' });
    expect(originalItemHeading).toBeInTheDocument();

    expect(screen.getByText(/Showing 2 of 2 templates/i)).toBeInTheDocument();
  });

  test('No templates found', async () => {
    api.get.mockResolvedValueOnce(emptyLibrary);

    renderModal();

    expect(await screen.findByText(/No templates found\./i)).toBeInTheDocument();
    expect(screen.getByText(/Showing 0 of 0 templates/i)).toBeInTheDocument();
  });

  test('should close the confirmModal]', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValueOnce(templateData);
    renderModal();
  
    const card = await screen.findByText('game1');
    const deleteButton = within(card.closest('div')).getByRole('button');
    await user.click(deleteButton);

    const confirmModal = await screen.findByTestId('confirm-modal');
    expect(confirmModal).toBeInTheDocument();

    const cancelButton = within(confirmModal).getByTestId('confirm-no');
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('confirm-modal')).not.toBeInTheDocument();
    });
  
    expect(screen.getByText('game1')).toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
  });
});
