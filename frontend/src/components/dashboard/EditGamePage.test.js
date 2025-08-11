import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('lucide-react', () => ({
  ArrowLeft: (p) => <span data-testid="icon-arrow" {...p} />,
  Save: (p) => <span data-testid="icon-save" {...p} />,
  Settings: (p) => <span data-testid="icon-settings" {...p} />,
}));

// mock api
jest.mock('../../utils/api', () => {
  const mockUpdateRoom = jest.fn();
  return {
    __esModule: true,
    default: {
      updateRoom: mockUpdateRoom,
    },
    mockUpdateRoom,
  };
});


const { mockUpdateRoom } = jest.requireMock('../../utils/api');
import EditGamePage from './EditGamePage';

describe('EditGamePage', () => {
  const roomData = {
    id: 123,
    title: 'game123',
    category: 'chemistry',
    level: 'Medium',
    time_limit: 35,
    description: 'description123',
    is_active: false,
    created: '2025-07-01',
  };

  let openSpy;
  let addListenerSpy;
  let removeListenerSpy;
  let alertSpy;
  let setItemSpy;
  let removeItemSpy;

  const storageProto = Object.getPrototypeOf(window.localStorage);

  beforeEach(() => {
    mockUpdateRoom.mockReset();

    openSpy = jest.spyOn(window, 'open').mockImplementation(() => ({
      closed: 0,
      location: { href: '' },
    }));
    addListenerSpy = jest.spyOn(window, 'addEventListener');
    removeListenerSpy = jest.spyOn(window, 'removeEventListener');
    alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});

    setItemSpy = jest.spyOn(storageProto, 'setItem');
    removeItemSpy = jest.spyOn(storageProto, 'removeItem');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  const setup = (room = roomData) => {
    const onBack = jest.fn();
    const onSave = jest.fn();
    render(<EditGamePage room={room} onBack={onBack} onSave={onSave} />);
    return { onBack, onSave };
  };

  const getFormDetails = () => {
    const selects = screen.getAllByRole('combobox');
    const textboxes = screen.getAllByRole('textbox');
    const titleInput = textboxes[0];
    const descriptionInput = textboxes[1];
    const spinners = screen.getAllByRole('spinbutton');
    const timeInput = spinners[0];

    return { selects, titleInput, descriptionInput, timeInput };
  };

  test('fetch pre-fills roomDetails', () => {
    setup();

    expect(screen.getByRole('heading', { name: /edit room/i })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: /game information/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('heading', { name: /game description/i }).length).toBeGreaterThan(0);

    const { selects, titleInput, descriptionInput, timeInput } = getFormDetails();

    expect(titleInput).toHaveValue(roomData.title);
    expect(selects[0]).toHaveValue(roomData.category);
    expect(selects[1]).toHaveValue(roomData.level);
    expect(timeInput).toHaveValue(roomData.time_limit);
    expect(descriptionInput).toHaveValue(roomData.description);
  });

  test('handle back to game list', async () => {
    const { onBack } = setup();
    await userEvent.click(screen.getByRole('button', { name: /back to list/i }));
    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  test('handle save room details with missing fields', async () => {
    setup();

    const { descriptionInput } = getFormDetails();
    await userEvent.clear(descriptionInput);

    await userEvent.click(screen.getByRole('button', { name: /save info only/i }));
    expect(alertSpy).toHaveBeenCalledWith('Please fill in all fields');
  });

  test('update room info successfully', async () => {
    const { onSave } = setup();

    mockUpdateRoom.mockResolvedValue({
      id: 123,
      name: 'game1234',
      category: 'statistics',
      level: 'Hard',
      is_active: true,
      created_at: '2025-08-11',
      time_limit: 50,
      description: '12345',
    });

    const { selects, titleInput, descriptionInput, timeInput } = getFormDetails();
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, 'game1234');

    await userEvent.selectOptions(selects[0], 'statistics');
    await userEvent.selectOptions(selects[1], 'Hard');
    await userEvent.clear(timeInput);
    await userEvent.type(timeInput, '50');
    await userEvent.clear(descriptionInput);
    await userEvent.type(descriptionInput, '12345');

    await userEvent.click(screen.getByRole('button', { name: /save info only/i }));

    expect(mockUpdateRoom).toHaveBeenCalledTimes(1);
    const [index, payload] = mockUpdateRoom.mock.calls[0];
    expect(index).toBe(roomData.id);
    expect(payload).toMatchObject({
      name: 'game1234',
      description: '12345',
      time_limit: 50,
      category: 'statistics',
      level: 'Hard',
      is_active: true,
    });

    expect(onSave).toHaveBeenCalledTimes(1);
    const result = onSave.mock.calls[0][0];
    expect(result).toMatchObject({
      id: '123',
      title: 'game1234',
      category: 'statistics',
      level: 'Hard',
      status: 'Active',
      is_active: true,
      created: '2025-08-11',
      time_limit: 50,
      description: '12345',
    });
  });

  test('faild to save updated info', async () => {
    setup();
    mockUpdateRoom.mockRejectedValue(new Error('ops'));

    await userEvent.click(screen.getByRole('button', { name: /save info only/i }));
    await Promise.resolve();
    expect(alertSpy).toHaveBeenCalledWith('Update failed: ops');
  });

  
  test('ignore GAME_UPDATED messages', async () => {
    const { onSave } = setup();
    await userEvent.click(screen.getByRole('button', { name: /edit scenes & hotspots/i }));
    expect(addListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'https://12345.com',
        data: {
          type: 'GAME_UPDATED',
          success: true,
          gameData: {
            id: 999,
            name: '123',
            is_active: 1,
            created_at: '2025-07-21T00:00:00Z',
          },
        },
      })
    );

    expect(onSave).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalledWith('editingGameData');

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        data: { type: 'GAME_EDITOR_CLOSED' },
      })
    );
    expect(removeListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));
  });

  test('handle closing new window', () => {
    jest.useFakeTimers();

    setup();
    const fakeWin = { closed: 0 };
    openSpy.mockReturnValueOnce(fakeWin);

    fireEvent.click(screen.getByRole('button', { name: /edit scenes & hotspots/i }));
    expect(addListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));

    fakeWin.closed = true;
    jest.advanceTimersByTime(1200);
    jest.runOnlyPendingTimers();

    expect(removeItemSpy).toHaveBeenCalledWith('editingGameData');
    expect(removeListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));

    jest.useRealTimers();
  });

  test('open game editor interface successfully', async () => {
    const { onSave } = setup();

    await userEvent.click(screen.getByRole('button', { name: /edit scenes & hotspots/i }));

    expect(openSpy).toHaveBeenCalledTimes(1);
    const interfaceUrl = openSpy.mock.calls[0][0];
    expect(interfaceUrl).toContain(`/game-editor?edit=${roomData.id}`);

    expect(setItemSpy).toHaveBeenCalledWith('editingGameData', expect.any(String));
    const payload = JSON.parse(setItemSpy.mock.calls[0][1]);
    expect(payload).toMatchObject({
      title: roomData.title,
      description: roomData.description,
      category: roomData.category,
      level: roomData.level,
      time_limit: roomData.time_limit,
      roomId: roomData.id,
      isEdit: true,
    });

    expect(addListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        data: {
          type: 'GAME_UPDATED',
          success: true,
          gameData: {
            id: 123,
            name: 'edited game',
            is_active: true,
            created_at: '2025-07-20T03:20:00Z',
          },
        },
      })
    );

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedData = onSave.mock.calls[0][0];
    expect(savedData).toMatchObject({
      id: '123',
      title: 'edited game',
      status: 'Active',
      is_active: true,
      created: '2025-07-20',
      category: roomData.category,
      level: roomData.level,
      description: roomData.description,
      time_limit: roomData.time_limit,
    });

    expect(removeItemSpy).toHaveBeenCalledWith('editingGameData');
    expect(removeListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));
  });
});