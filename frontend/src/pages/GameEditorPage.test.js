import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import GameEditorPage from './GameEditorPage';

let MOCK_COMPLETE_PAYLOAD = {
  isEdit: false,
  title: 'Default Title',
  description: '',
  category: 'Chemistry',
  level: 'Easy',
  expected_participants: 25,
  backgrounds: [],
  backgroundNames: {},
  hotspotsByBg: {}
};

// Mock the API
jest.mock('../utils/api', () => ({
  get: jest.fn(),
  fetchRoom: jest.fn(),
  createRoom: jest.fn(),
  updateRoom: jest.fn(),
  createHotspots: jest.fn(),
  createPuzzle: jest.fn(),
  createClue: jest.fn(),
  createInteraction: jest.fn(),
  updateHotspot: jest.fn(),
}));

// Mock GameEditorInterface component
jest.mock('../components/dashboard/GameEditorInterface', () => {
  return function MockGameEditorInterface({ gameData, onBack, onComplete }) {
    return (
      <div data-testid="game-editor-interface">
        <div data-testid="game-title">{gameData?.title || 'No title'}</div>
        <pre data-testid="game-data">{JSON.stringify(gameData)}</pre>
        <button data-testid="back-button" onClick={onBack}>Back</button>
        <button
          data-testid="complete-button"
          onClick={() => onComplete(MOCK_COMPLETE_PAYLOAD)}
        >
          Complete
        </button>
      </div>
    );
  };
});

const renderWithRouter = (ui) => render(<BrowserRouter>{ui}</BrowserRouter>);

// Mock window methods
Object.defineProperty(window, 'opener', { writable: true,
  value: {
    postMessage: jest.fn(),
  },
});
Object.defineProperty(window, 'close', { writable: true, value: jest.fn() });

const ls = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
Object.defineProperty(window, 'localStorage', { value: ls });

describe('Test GameEditorPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    Object.defineProperty(window, 'opener', {
      writable: true,
      value: {
        postMessage: jest.fn(),
        close: jest.fn(),
      },
    });
  
    Object.defineProperty(window, 'close', {
      writable: true,
      value: jest.fn(),
    });
  
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '', href: '/', origin: 'http://localhost:3000' },
    });

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: false,
      title: 'Default Title',
      description: '',
      category: 'Chemistry',
      level: 'Easy',
      expected_participants: 25,
      backgrounds: [],
      backgroundNames: {},
      hotspotsByBg: {}
    };
  });

  test('shows error when no initial data', async () => {
    ls.getItem.mockReturnValue(null);

    renderWithRouter(<GameEditorPage />);

    expect(await screen.findByText(/No game data found/i)).toBeInTheDocument();
    expect(screen.getByText('Go Back')).toBeInTheDocument();
  });

  test('rejects expired data', async () => {
    const stale = Date.now() - (60 * 60 * 1000 + 1000);
    ls.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({ title: 'Stale', timestamp: stale });
      }
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    expect(
      await screen.findByText(/Game data has expired/i)
    ).toBeInTheDocument();
  });

  test('loads from create mode and renders the editor', async () => {
    const now = Date.now();
    ls.getItem.mockImplementation((key) => {
      if (key === 'pendingGameData') {
        return JSON.stringify({
          title: 'title1',
          description: 'Desc',
          category: 'Chemistry',
          level: 'Easy',
          time_limit: 123,
          timestamp: now,
        });
      }
      if (key === 'token') return 'token-1';
      return null;
    });

    renderWithRouter(<GameEditorPage />);

    expect(await screen.findByTestId('game-editor-interface')).toBeInTheDocument();
    expect(screen.getByTestId('game-title')).toHaveTextContent('title1');
  });

  test('loads from edit mode', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '?edit=11', href: '/', origin: 'http://localhost:3000' },
    });

    // editing data exists
    const now = Date.now();
    ls.getItem.mockImplementation((key) => {
      if (key === 'editingGameData') {
        return JSON.stringify({ title: 'title1', isEdit: true, roomId: 11, timestamp: now });
      }
      return null;
    });

    const api = require('../utils/api');
    api.fetchRoom.mockResolvedValue({
      scenes: [
        {
          id: 100,
          background_id: 10,
          image_path: 'bg-1.jpg',
          scene: 'lab1',
          hotspots: [
            {
              id: 900,
              x: 1, y: 2, width: 3, height: 4,
              type: 'navigation',
              tooltip: 'to next',
              target_room_id: 20,
              puzzle_id: 'pz1',
              clue_id: 'cl1',
              interaction_id: 'ix1',
              required_puzzles: 1,
              escape_message: 'escape',
            }
          ]
        },
        {
          id: 200,
          background_id: 20,
          image_path: 'bg-2.jpg',
          scene: 'lab2',
          hotspots: [],
        }
      ],
      puzzles: [{ id: 'pz1', type: 'multiple_choice', question: 'Q', answer: 'A', options: ['A', 'B'] }],
      clues: [{ id: 'cl1', clue_text: 'hint' }],
      interactions: [{ id: 'ix1', title: 'Door', interaction_text: 'Locked' }],
    });

    renderWithRouter(<GameEditorPage />);

    // Editor visible
    expect(await screen.findByTestId('game-editor-interface')).toBeInTheDocument();

    const parsed = JSON.parse(screen.getByTestId('game-data').textContent);
    expect(parsed.backgrounds).toEqual(['bg-1.jpg', 'bg-2.jpg']);
    expect(parsed.backgroundNames['0']).toBe('lab1');
    expect(parsed.backgroundNames['1']).toBe('lab2');

    const hs0 = parsed.hotspotsByBg['0'][0];
    expect(hs0.type).toBe('navigation');
    expect(hs0.targetScene).toBe('1');
    expect(hs0.puzzles?.[0]?.id).toBe('pz1');
    expect(hs0.clues?.[0]?.id).toBe('cl1');
    expect(hs0.interaction).toEqual({ id: 'ix1', title: 'Door', interaction_text: 'Locked' });
    expect(hs0.required_puzzles).toEqual(1);
    expect(hs0.escape_message).toBe('escape');

    expect(api.fetchRoom).toHaveBeenCalledWith('11');
  });

  test('loads template', async () => {
    const now = Date.now();
    const initial = { title: 'title1', timestamp: now, templateId: 555 };
    const encoded = encodeURIComponent(JSON.stringify(initial));

    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: `?data=${encoded}`, href: '/', origin: 'http://localhost:3000' },
    });

    const api = require('../utils/api');
    api.get.mockResolvedValue({
      backgrounds: [
        {
          id: 101,
          image_path: 'bg-1.jpg',
          scene_name: 'lab1',
          hotspots: [
            {
              id: 9001,
              x: 1, y: 2, width: 3, height: 4,
              type: 'navigation',
              tooltip: 'to 2',
              target_room_id: 202,
              puzzle: { id: 'pz1', type: 'multiple choice', question: 'Q1', answer: 'lab1', options: ['lab1', 'lab2'] },
              clue: { id: 'cl1', clue_text: 'hint1' },
              interaction: { title: 'Box', interaction_text: 'Closed' },
              required_puzzles: 1,
              escape_message: 'esc'
            }
          ]
        },
        { id: 202, image_path: 'bg-2.jpg', hotspots: [] }
      ]
    });

    renderWithRouter(<GameEditorPage />);

    const parsed = JSON.parse((await screen.findByTestId('game-data')).textContent);
    expect(parsed.title).toBe('title1');
    expect(parsed.backgrounds).toEqual(['bg-1.jpg', 'bg-2.jpg']);
    expect(parsed.backgroundNames['0']).toBe('lab1');
    expect(parsed.backgroundNames['1']).toBe('Scene 2');

    const hs = parsed.hotspotsByBg['0'][0];
    expect(hs.id).toBe('template_9001');
    expect(hs.targetScene).toBe('1');
    expect(hs.puzzles?.length).toBe(1);
    expect(hs.clues?.length).toBe(1);
    expect(hs.interaction).toEqual({ title: 'Box', interaction_text: 'Closed' });
    expect(hs.required_puzzles).toEqual(1);
    expect(hs.escape_message).toBe('esc');
  });

  test('fail to load template', async () => {
    const now = Date.now();
    const initial = { title: 'title', timestamp: now, templateId: 111 };
    const encoded = encodeURIComponent(JSON.stringify(initial));

    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: `?data=${encoded}`, href: '/', origin: 'http://localhost:3000' },
    });

    const api = require('../utils/api');
    api.get.mockRejectedValue(new Error('down'));

    renderWithRouter(<GameEditorPage />);

    expect(
      await screen.findByText(/Failed to load game template/i)
    ).toBeInTheDocument();
  });

  test('fetchRoom fails on edit-mode', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '?edit=999', href: '/', origin: 'http://localhost:3000' },
    });

    const now = Date.now();
    ls.getItem.mockImplementation((key) => {
      if (key === 'editingGameData') {
        return JSON.stringify({ title: 'title132', isEdit: true, roomId: 999, timestamp: now });
      }
      return null;
    });

    // fetchRoom fails
    const api = require('../utils/api');
    api.fetchRoom.mockRejectedValue(new Error('boom'));

    renderWithRouter(<GameEditorPage />);

    expect(await screen.findByTestId('game-editor-interface')).toBeInTheDocument();
    expect(screen.getByTestId('game-title')).toHaveTextContent('title132');
  });

  test('Back button posts message and closes when window.opener exists', async () => {
    const now = Date.now();
    ls.getItem.mockImplementation((k) =>
      k === 'pendingGameData' ? JSON.stringify({ title: 'title123', timestamp: now }) : null
    );

    renderWithRouter(<GameEditorPage />);
    await screen.findByTestId('back-button');

    screen.getByTestId('back-button').click();

    await waitFor(() => {
      expect(window.opener.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'GAME_EDITOR_CLOSED', timestamp: expect.any(Number) }),
        'http://localhost:3000'
      );
      expect(window.close).toHaveBeenCalled();
    });
  });

  test('navigates to / when no window.opener', async () => {
    Object.defineProperty(window, 'opener', { writable: true, value: null });

    const now = Date.now();
    ls.getItem.mockImplementation((k) =>
      k === 'pendingGameData' ? JSON.stringify({ title: 'title123', timestamp: now }) : null
    );

    renderWithRouter(<GameEditorPage />);
    await screen.findByTestId('back-button');

    screen.getByTestId('back-button').click();
  });

  test('beforeunload posts a message to opener if present', async () => {
    const now = Date.now();
    ls.getItem.mockImplementation((k) =>
      k === 'pendingGameData' ? JSON.stringify({ title: 'Unload', timestamp: now }) : null
    );

    renderWithRouter(<GameEditorPage />);
    await screen.findByTestId('game-editor-interface');

    // Fire beforeunload
    window.dispatchEvent(new Event('beforeunload'));

    expect(window.opener.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'GAME_EDITOR_CLOSED', timestamp: expect.any(Number) }),
      'http://localhost:3000'
    );
  });

  test('creates puzzle/clue/interaction/hotspots', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '', href: '/', origin: 'http://localhost:3000' },
    });

    const now = Date.now();
    ls.getItem.mockImplementation((k) => {
      if (k === 'pendingGameData') {
        return JSON.stringify({ title: 'title123', timestamp: now, time_limit: 300 });
      }
      if (k === 'token') return 'mock-token';
      return null;
    });

    const api = require('../utils/api');
    api.createRoom.mockResolvedValue({ id: 42 });
    api.fetchRoom
      .mockResolvedValueOnce({
        scenes: [
          { id: 100, background_id: 100, image_path: 'bg-1.jpg' },
          { id: 200, background_id: 200, image_path: 'bg-2.jpg' },
        ]
      })
      .mockResolvedValueOnce({
        scenes: [
          { id: 100, background_id: 100, image_path: 'bg-1.jpg' },
          { id: 200, background_id: 200, image_path: 'bg-2.jpg' },
        ]
      });

    api.createPuzzle.mockResolvedValue({ id: 501 });
    api.createClue.mockResolvedValue({ id: 601 });
    api.createInteraction.mockResolvedValue({ id: 701 });
    api.createHotspots.mockResolvedValue({ ok: true });

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: false,
      title: 'title123',
      description: 'Desc',
      category: 'Chemistry',
      level: 'Easy',
      expected_participants: 25,
      backgrounds: ['bg-1.jpg', 'bg-2.jpg'],
      backgroundNames: { 0: 'A', 1: 'B' },
      hotspotsByBg: {
        '0': [{
          id: 'h1',
          x: 10, y: 20, width: 30, height: 40,
          type: 'navigation',
          tooltip: 'to B',
          targetScene: '1',
          puzzles: [{ id: 'pz1', type: 'multiple choice', question: 'Q1', answer: 'lab1', options: ['lab1', 'lab2'] }],
          clues: [{ id: 'cl1', clue_text: 'hint' }],
          interaction: { title: 'Door', interaction_text: 'Locked' },
          required_puzzles: 1,
          escape_message: 'escape!'
        }]
      }
    };

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    // Assert the createRoom payload
    await waitFor(() => expect(api.createRoom).toHaveBeenCalledTimes(1));
    const payload = api.createRoom.mock.calls[0][0];

    expect(payload).toMatchObject({
      name: 'title123',
      description: 'Desc',
      is_active: true,
      category: 'Chemistry',
      level: 'Easy',
      time_limit: 300,
      expected_participants: 25,
      backgrounds: ['bg-1.jpg', 'bg-2.jpg'],
      background_names: { 0: 'A', 1: 'B' },
    });

    const hs0 = payload.hotspots_by_bg['0'][0];
    expect(hs0.requiredPuzzles).toEqual(1);
    expect(hs0.escapeMessage).toBe('escape!');
    expect(hs0.required_puzzles).toBeUndefined();
    expect(hs0.escape_message).toBeUndefined();

    await waitFor(() => {
      expect(api.createPuzzle).toHaveBeenCalledTimes(1);
      expect(api.createClue).toHaveBeenCalledTimes(1);
      expect(api.createInteraction).toHaveBeenCalledTimes(1);
      expect(api.createHotspots).toHaveBeenCalledTimes(1);
    });

    const createdHotspots = api.createHotspots.mock.calls[0][0];
    expect(createdHotspots).toHaveLength(1);
    expect(createdHotspots[0]).toMatchObject({
      background_id: 100,
      target_room_id: 200,
      puzzle_id: 501,
      clue_id: 601,
      interaction_id: 701,
      required_puzzles: 1,
      escape_message: 'escape!',
    });

    await waitFor(() => {
      expect(window.opener.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'GAME_CREATED', success: true }),
        'http://localhost:3000'
      );
      expect(window.close).toHaveBeenCalled();
    });
  });

  test('shows auth error if token missing', async () => {
    const now = Date.now();
    ls.getItem.mockImplementation((k) =>
      k === 'pendingGameData' ? JSON.stringify({ title: 'No Token', timestamp: now }) : null
    );

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    expect(
      await screen.findByText(/Not authenticated/i)
    ).toBeInTheDocument();
  });

  test('updateRoom, then creates all hotspots as new, posts GAME_UPDATED', async () => {
    // Edit mode via URL
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '?edit=7', href: '/', origin: 'http://localhost:3000' },
    });

    const now = Date.now();
    ls.getItem.mockImplementation((k) => {
      if (k === 'editingGameData') {
        return JSON.stringify({ title: 'title123', isEdit: true, roomId: 7, time_limit: 600, timestamp: now });
      }
      if (k === 'token') return 'mock-token';
      return null;
    });

    const api = require('../utils/api');
    api.updateRoom.mockResolvedValue({ ok: true });
    api.fetchRoom.mockResolvedValue({
      scenes: [
        { id: 10, background_id: 10, image_path: 'bg-1.jpg' },
        { id: 20, background_id: 20, image_path: 'bg-2.jpg' },
      ]
    });
    api.createPuzzle.mockResolvedValue({ id: 900 });
    api.createClue.mockResolvedValue({ id: 901 });
    api.createInteraction.mockResolvedValue({ id: 902 });
    api.createHotspots.mockResolvedValue({ ok: true });

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: true,
      roomId: 7,
      title: 'title123',
      description: '',
      category: 'Chemistry',
      level: 'Easy',
      expected_participants: 25,
      backgrounds: ['bg-1.jpg', 'bg-2.jpg'],
      backgroundNames: { 0: 'lab1', 1: 'S2' },
      hotspotsByBg: { '0': [] } 
    };

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    // updateRoom
    await waitFor(() => {
      expect(api.updateRoom).toHaveBeenCalledTimes(1);
      expect(api.createRoom).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(window.opener.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'GAME_UPDATED', success: true }),
        'http://localhost:3000'
      );
      expect(window.close).toHaveBeenCalled();
    });
  });

  test('updateHotspots or createHotspots', async () => {
    // Create mode
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '', href: '/', origin: 'http://localhost:3000' },
    });

    const now = Date.now();
    ls.getItem.mockImplementation((k) => {
      if (k === 'pendingGameData') return JSON.stringify({ title: 'new', timestamp: now, time_limit: 120 });
      if (k === 'token') return 'mock-token';
      return null;
    });

    const api = require('../utils/api');
    api.createRoom.mockResolvedValue({ id: 88 });
    api.fetchRoom
      .mockResolvedValueOnce({
        scenes: [
          { id: 11, background_id: 110, image_path: 'bg-1.jpg' },
          { id: 22, background_id: 220, image_path: 'bg-2.jpg' }
        ]
      })
      .mockResolvedValueOnce({
        scenes: [
          { id: 11, background_id: 110, image_path: 'bg-1.jpg' },
          { id: 22, background_id: 220, image_path: 'bg-2.jpg' }
        ]
      });

    api.createHotspots.mockResolvedValue({ ok: true });
    api.updateHotspot.mockResolvedValue({ ok: true });

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: false,
      title: 'new',
      backgrounds: ['bg-1.jpg', 'bg-2.jpg'],
      backgroundNames: { 0: 'lab1', 1: 'S2' },
      hotspotsByBg: {
        '0': [
          {
            id: 1001,
            x: 1, y: 2, width: 3, height: 4,
            type: 'navigation',
            tooltip: 'nav',
            targetScene: '1',
            puzzles: [], clues: [], interaction: null,
            required_puzzles: ['a','b'],
            escape_message: '123'
          },
          {
            id: 1002,
            x: 5, y: 6, width: 7, height: 8,
            type: 'escape',
            tooltip: 'esc',
            targetScene: '',
            puzzles: [], clues: [], interaction: null,
            required_puzzles: 2,
            escape_message: '321'
          }
        ],
        '1': [
          {
            id: 'temp-1',
            x: 9, y: 10, width: 11, height: 12,
            type: 'clue',
            tooltip: 'new',
            targetScene: '',
            puzzles: [], clues: [], interaction: null,
            required_puzzles: null,
            escape_message: null
          }
        ]
      }
    };

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    await waitFor(() => {
      // new hotspot created
      expect(api.createHotspots).toHaveBeenCalledTimes(1);
      // existing hotspots updated
      expect(api.updateHotspot).toHaveBeenCalledTimes(2);
    });

    const [updId1, updData1] = api.updateHotspot.mock.calls[0];
    expect(updId1).toBe(1001);
    expect(updData1.type).toBe('navigation');
    expect(updData1.required_puzzles).toBeUndefined();
    expect(updData1.escape_message).toBeUndefined();
    expect(updData1.background_id).toBe(110);
    expect(updData1.target_room_id).toBe(220);

    const [updId2, updData2] = api.updateHotspot.mock.calls[1];
    expect(updId2).toBe(1002);
    expect(updData2.type).toBe('escape');
    expect(updData2.required_puzzles).toEqual(2);
    expect(updData2.escape_message).toBe('321');

    const created = api.createHotspots.mock.calls[0][0];
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      background_id: 220, 
      type: 'clue',
      target_room_id: null
    });
  });

  test('shows proper error text when handleComplete throws', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '', href: '/', origin: 'http://localhost:3000' },
    });

    const now = Date.now();
    ls.getItem.mockImplementation((k) => {
      if (k === 'pendingGameData') return JSON.stringify({ title: 'title123', timestamp: now });
      if (k === 'token') return 'mock-token';
      return null;
    });

    const api = require('../utils/api');
    api.createRoom.mockRejectedValue(new Error('server down'));

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: false,
      title: 'title123',
      backgrounds: [],
      backgroundNames: {},
      hotspotsByBg: {}
    };

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    expect(
      await screen.findByText(/Failed to create game/i)
    ).toBeInTheDocument();

    Object.defineProperty(window, 'location', {
      writable: true,
      value: { search: '?edit=5', href: '/', origin: 'http://localhost:3000' },
    });

    ls.getItem.mockImplementation((k) => {
      if (k === 'editingGameData') {
        return JSON.stringify({ title: 'title', isEdit: true, roomId: 5, timestamp: Date.now() });
      }
      if (k === 'token') return 'mock-token';
      return null;
    });

    api.updateRoom.mockRejectedValue(new Error('bad request'));

    MOCK_COMPLETE_PAYLOAD = {
      isEdit: true,
      roomId: 5,
      title: 'title',
      backgrounds: [],
      backgroundNames: {},
      hotspotsByBg: {}
    };

    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    expect(
      await screen.findByText(/Failed to update game/i)
    ).toBeInTheDocument();
  });

  test('skips hotspots when backgroundId mapping is missing', async () => {
    const api = require('../utils/api');
    api.createRoom.mockResolvedValue({ id: 9 });

    api.fetchRoom.mockResolvedValue({ scenes: [] });
    api.createHotspots.mockResolvedValue({});

    ls.getItem.mockImplementation((k) => {
      if (k === 'pendingGameData') {
        return JSON.stringify({ title: 'title', time_limit: 30, timestamp: Date.now() });
      }
      if (k === 'token') return 'mock-token';
      return null;
    });

    MOCK_COMPLETE_PAYLOAD = {
      title: 'title123',
      isEdit: false,
      time_limit: 300,
      backgrounds: ['bg-1.jpg'],
      backgroundNames: { '0': 'lab' },
      hotspotsByBg: {
        '0': [{ id: 'h1', x: 10, y: 10, width: 20, height: 20, type: 'clue', tooltip: 'clue' }]
      }
    };
    
    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();

    await waitFor(() => {
      expect(api.createRoom).toHaveBeenCalledTimes(1);
      expect(api.createHotspots).not.toHaveBeenCalled();
    });
  });

  test('navigates to dashboard when no opener exists', async () => {
    const api = require('../utils/api');
    Object.defineProperty(window, 'opener', { writable: true, value: null });
    Object.defineProperty(window, 'location', { writable: true, value: { href: '/something', origin: 'http://localhost:3000', search: '' } });
  
    const now = Date.now();
    ls.getItem.mockImplementation(k => {
      if (k === 'pendingGameData') return JSON.stringify({ title: 'OK', timestamp: now, time_limit: 60 });
      if (k === 'token') return 't';
      return null;
    });

    api.createRoom.mockResolvedValue({ id: 1 });
    api.fetchRoom.mockResolvedValue({ scenes: [{ id: 10, background_id: 10, image_path: 'bg.jpg' }] });
    api.createHotspots.mockResolvedValue({});

    MOCK_COMPLETE_PAYLOAD = { isEdit: false, title: 'OK', backgrounds: ['bg.jpg'], backgroundNames: { 0: 'S' }, hotspotsByBg: {} };
  
    renderWithRouter(<GameEditorPage />);
    (await screen.findByTestId('complete-button')).click();
  
    await waitFor(() => {
      expect(window.location.href).toBe('/');
    });
  });  
});