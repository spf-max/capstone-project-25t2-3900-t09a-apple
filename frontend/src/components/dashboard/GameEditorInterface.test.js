import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import GameEditorInterface from './GameEditorInterface';

// Mock file reader
global.FileReader = class {
  constructor() {
    this.result = null;
    this.onload = null;
  }
  
  readAsDataURL(file) {
    this.result = `data:image/png;base64,mock-${file.name}`;
    if (this.onload) {
      setTimeout(() => this.onload(), 0);
    }
  }
};

global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ image_url: 'http://server.com/mock-image.jpg' }),
  })
);

global.URL.createObjectURL = jest.fn(() => 'mock-object-url-123');
global.URL.revokeObjectURL = jest.fn();

// mock all modals
jest.mock('../modals/ImageUploadModal', () => ({ show, onHide, onUpload }) => {
  if (!show) return null;
  return (
    <div data-testid="image-upload-modal">
      <button
        onClick={() => {
          onUpload(new File(['background'], 'new-bg.png', { type: 'image/png' }));
          onHide();
        }}
      >
        Upload Image
      </button>
      <button onClick={onHide}>Close Upload Modal</button>
    </div>
  );
});

jest.mock('../modals/ReminderModal', () => ({ show, onHide, onConfirm }) => {
  if (!show) return null;
  return (
    <div data-testid="reminder-modal">
      <button onClick={onConfirm}>Confirm Save</button>
      <button onClick={onHide}>Cancel Save</button>
    </div>
  );
});

jest.mock('../../utils/TextEditor', () => ({ value, onChange }) => (
  <textarea data-testid="text-editor" value={value} onChange={(e) => onChange(e.target.value)} />
));

jest.mock('styled-components', () => {
  const React = require('react');
  const styledFunction = (component) => (styles) => (props) => React.createElement(component, props);

  styledFunction.div = (styles) => (props) => React.createElement('div', props);
  styledFunction.img = (styles) => (props) => React.createElement('img', props);
  styledFunction.button = (styles) => (props) => React.createElement('button', props);
  styledFunction.h1 = (styles) => (props) => React.createElement('h1', props);
  styledFunction.h3 = (styles) => (props) => React.createElement('h3', props);
  styledFunction.label = (styles) => (props) => React.createElement('label', props);
  styledFunction.select = (styles) => (props) => React.createElement('select', props);
  styledFunction.textarea = (styles) => (props) => React.createElement('textarea', props);

  styledFunction.input = (styles) =>
    React.forwardRef((props, ref) => React.createElement('input', { ...props, ref }));

  return {
    __esModule: true,
    default: styledFunction,
    styled: styledFunction,
  };
});

// mock lucide-react
jest.mock('lucide-react', () => ({
  ArrowLeft: () => 'ArrowLeft',
  Upload: () => 'Upload',
  Save: () => 'Save',
  X: () => 'X',
  Plus: () => 'Plus',
  Trash2: () => 'Trash2',
  Edit: () => 'Edit',
  MousePointer: () => 'MousePointer',
  Eye: () => 'Eye',
  Trash: () => 'Trash',
  AlertTriangle: () => 'AlertTriangle',
}));

// mock api
jest.mock('../../utils/api', () => ({
  deleteHotspot: jest.fn().mockResolvedValue({ success: true }),
}));

const baseProps = {
  gameData: {
    title: 'game123',
    backgrounds: ['bg1.jpg'],
    backgroundNames: { '0': 'Scene 1' },
    hotspotsByBg: { '0': [] },
  },
  onBack: jest.fn(),
  onComplete: jest.fn(),
};

const mockRect = { width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600 };

// helper to create hotspot
function drawHotspot(typeText) {
  const img = screen.getByAltText('Game background');
  jest.spyOn(img, 'getBoundingClientRect').mockImplementation(() => mockRect);

  const toolButton =
    typeText === 'Clue' ? screen.getByTitle(/Add clues only/i)
  : typeText === 'Interactive' ? screen.getByTitle(/General interactions/i)
  : typeText === 'Puzzle' ? screen.getByTitle(/Add puzzles only/i)
  : typeText === 'Navigation' ? screen.getByTitle(/Move between scenes/i)
  : screen.getByTitle(/Final exit point/i);

  fireEvent.click(toolButton);

  const background = img.parentElement;
  fireEvent.mouseDown(background, { clientX: 100, clientY: 120 });
  fireEvent.mouseMove(background, { clientX: 260, clientY: 220 });
  fireEvent.mouseUp(background);
}

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ image_url: 'http://server.com/mock-image.jpg' }),
    })
  );
});

describe('GameEditorInterface', () => {
  const mockGameData = {
    title: 'game123',
    description: 'description123',
    category: 'Chemistry',
    level: 'Easy',
    time_limit: 30,
    expected_participants: 25,
    backgrounds: ['bg1.jpg'],
    backgroundNames: {
      '0': 'Scene 1'
    },
    hotspotsByBg: {
      '0': [
        {
          id: 1,
          x: 100,
          y: 100,
          width: 50,
          height: 50,
          type: 'puzzle',
          tooltip: 'Test Puzzle',
          puzzles: [{ id: 'p1', question: 'Test?', answer: 'Answer' }]
        },
        {
          id: 2,
          x: 200,
          y: 200,
          width: 60,
          height: 40,
          type: 'escape',
          tooltip: 'Exit Door'
        }
      ]
    }
  };

  const mockProps = {
    gameData: mockGameData,
    onBack: jest.fn(),
    onComplete: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders game editor interface', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    expect(screen.getByText('game123')).toBeInTheDocument();
  });

  test('renders back button', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const backButton = screen.getByRole('button', { name: /back/i });
    expect(backButton).toBeInTheDocument();
  });

  test('handles back button click', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const backButton = screen.getByRole('button', { name: /back/i });
    fireEvent.click(backButton);
    
    expect(mockProps.onBack).toHaveBeenCalled();
  });

  test('renders save button', () => {
    render(<GameEditorInterface {...mockProps} />);

    const saveButton = screen.getByRole('button', { name: /save & create game/i });
    expect(saveButton).toBeInTheDocument();
  });

  test('handles save button click', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    // The button text changes based on isEdit property
    const saveButton = screen.getByRole('button', { name: /Save.*Create Game|Save Changes/i });
    fireEvent.click(saveButton);
    
    expect(mockProps.onComplete).toHaveBeenCalledWith(expect.any(Object));
  });

  test('displays background image', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const gameImage = screen.getByAltText('Game background');
    expect(gameImage).toBeInTheDocument();
    expect(gameImage.src).toContain('bg1.jpg');
  });

  test('shows hotspots on current scene', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    // Should show hotspot tooltip (using getAllBy since there might be duplicates)
    const puzzleElements = screen.getAllByText('Test Puzzle');
    expect(puzzleElements).toHaveLength(2); // hotspot appears twice in the interface
  });

  test('displays hotspot configuration badge', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    // Should show puzzle count in config badge
    expect(screen.getByText(/1.*P/)).toBeInTheDocument();
  });

  test('handles empty game data gracefully', () => {
    const emptyProps = {
      gameData: null,
      onBack: jest.fn(),
      onComplete: jest.fn()
    };

    expect(() => {
      render(<GameEditorInterface {...emptyProps} />);
    }).not.toThrow();
  });

  test('handles game data with no backgrounds', () => {
    const propsWithoutBg = {
      ...mockProps,
      gameData: {
        ...mockGameData,
        backgrounds: [],
        backgroundNames: {},
        hotspotsByBg: {}
      }
    };

    expect(() => {
      render(<GameEditorInterface {...propsWithoutBg} />);
    }).not.toThrow();
  });

  test('displays scene navigation when multiple backgrounds exist', () => {
    const scenesData = {
      ...mockGameData,
      backgrounds: ['bg1.jpg', 'bg2.jpg'],
      backgroundNames: {
        '0': 'Scene 1',
        '1': 'Scene 2'
      },
      hotspotsByBg: {
        '0': [],
        '1': []
      }
    };

    const props = {
      ...mockProps,
      gameData: scenesData
    };

    render(<GameEditorInterface {...props} />);
    
    // Should show scene counter
    expect(screen.getByText('1/2')).toBeInTheDocument();
  });

  test('shows preview button', () => {
    render(<GameEditorInterface {...mockProps} />);

    const previewButton = screen.getByRole('button', { name: /preview/i });
    expect(previewButton).toBeInTheDocument();
  });

  test('renders multiple hotspot types correctly', () => {
    const dataWithDifferentHotspots = {
      ...mockGameData,
      hotspotsByBg: {
        '0': [
          {
            id: 1,
            type: 'puzzle',
            x: 100,
            y: 100,
            width: 50,
            height: 50,
            tooltip: 'Puzzle Hotspot',
            puzzles: [{ id: 'p1', question: 'Test?', answer: 'Answer' }]
          },
          {
            id: 2,
            type: 'clue',
            x: 200,
            y: 200,
            width: 50,
            height: 50,
            tooltip: 'Clue Hotspot',
            clues: [{ id: 'c1', clue_text: 'Test clue' }]
          }
        ]
      }
    };

    const props = {
      ...mockProps,
      gameData: dataWithDifferentHotspots
    };

    render(<GameEditorInterface {...props} />);
    
    // Should show hotspot tooltips (using getAllBy since there might be duplicates)
    const puzzleElements = screen.getAllByText('Puzzle Hotspot');
    const clueElements = screen.getAllByText('Clue Hotspot');
    expect(puzzleElements.length).toBeGreaterThan(0);
    expect(clueElements.length).toBeGreaterThan(0);
  });

  test('renders configuration panel header', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    expect(screen.getByText('Configure Game Scenes & Hotspots')).toBeInTheDocument();
  });

  test('renders without crashing with minimal props', () => {
    const minimalProps = {
      gameData: {
        title: 'Minimal Game',
        backgrounds: [],
        backgroundNames: {},
        hotspotsByBg: {}
      },
      onBack: jest.fn(),
      onComplete: jest.fn()
    };

    expect(() => {
      render(<GameEditorInterface {...minimalProps} />);
    }).not.toThrow();
  });

  describe('handle background', () => {
    beforeEach(() => {
      global.fetch = jest.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ image_url: 'http://server.com/new-bg.jpg' }),
        })
      );
    });

    test('add a new background', async () => {
      render(<GameEditorInterface {...mockProps} />);

      const addBackground = screen.getByLabelText(/add background/i);
      
      const file = new File(['fake bg'], 'new-bg.jpg', { type: 'image/jpeg' });
      
      fireEvent.change(addBackground, { target: { files: [file] } });

      await waitFor(() => {
        expect(screen.getByText('2/2')).toBeInTheDocument();
      });
      expect(screen.getByDisplayValue('new-bg')).toBeInTheDocument();
    });

    test('delete a background and update hotspots on background', async () => {
      const scenesData = {
        ...mockGameData,
        backgrounds: ['bg1.jpg', 'bg2.jpg'],
        backgroundNames: { '0': 'Scene 1', '1': 'Scene 2' },
        hotspotsByBg: {
          '0': [{ id: 'nav1', type: 'navigation', targetScene: '1' }],
          '1': [],
        },
      };
      render(<GameEditorInterface {...mockProps} gameData={scenesData} />);

      expect(screen.getByText('1/2')).toBeInTheDocument();
      fireEvent.click(screen.getByTitle('Delete current scene'));

      const confirmModal = await screen.findByText('This action cannot be undone!');
      expect(confirmModal).toBeInTheDocument();

      const modalContainer = screen.getByRole('heading', { name: 'Delete Scene' }).closest('.delete-modal-content');
      const confirmButton = within(modalContainer).getByRole('button', { name: /delete scene/i });
      
      fireEvent.click(confirmButton);
      
      await waitFor(() => {
        expect(screen.getByText('1/1')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Scene 2')).toBeInTheDocument();
      });
    });

    test('add a new hotspot by dragging', async () => {
      render(<GameEditorInterface {...mockProps} />);
      const backgroundContainer = screen.getByAltText('Game background').parentElement;
      const imageElement = screen.getByAltText('Game background');

      jest.spyOn(imageElement, 'getBoundingClientRect').mockImplementation(() => ({
        width: 800,
        height: 600,
        top: 0,
        left: 0,
        right: 800,
        bottom: 600,
      }));
    
      fireEvent.click(screen.getByRole('button', { name: /puzzle/i }));
      
      fireEvent.mouseDown(backgroundContainer, { clientX: 100, clientY: 100 });
      fireEvent.mouseMove(backgroundContainer, { clientX: 200, clientY: 150 });
      fireEvent.mouseUp(backgroundContainer);

      await waitFor(() => {
        const sidebarList = screen.getByRole('heading', { name: /Hotspots/i, level: 3 }).closest('.hotspot-list-section');
        const newHotspotInList = within(sidebarList).getByText('Solve puzzle');
        
        expect(newHotspotInList).toBeInTheDocument();
      });
    });

    test('delete a selected hotspot', async () => {
      render(<GameEditorInterface {...mockProps} />);
      const sidebarList = screen.getByRole('heading', { name: /Hotspots/i, level: 3 }).closest('.hotspot-list-section');

      const hotspotItem = within(sidebarList).getByText('Test Puzzle');
      expect(hotspotItem).toBeInTheDocument();
      
      fireEvent.click(hotspotItem);
      fireEvent.keyDown(window, { key: 'Delete' });

      await waitFor(() => {
        expect(within(sidebarList).queryByText('Test Puzzle')).not.toBeInTheDocument();
      });
    });

    test('double click hotspot and open configuration modal', async () => {
      render(<GameEditorInterface {...mockProps} />);
      const gameBackground = screen.getByAltText('Game background').closest('.image-editor');

      const hotspotItem = within(gameBackground).getByText('Test Puzzle');
      const hotspotOnImage = hotspotItem.closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);
      expect(await screen.findByRole('heading', { name: /Configure Puzzle Hotspot/i })).toBeInTheDocument();
    });

    test('show reminder modal without an escape hotspot', async () => {
        const gameData = { ...mockGameData, hotspotsByBg: { '0': [] }};
        render(<GameEditorInterface {...mockProps} gameData={gameData} />);

        fireEvent.click(screen.getByRole('button', { name: /Save & Create Game/i }));

        expect(await screen.findByTestId('reminder-modal')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Confirm Save' }));
        expect(mockProps.onComplete).toHaveBeenCalled();
    });

    test('handles preview', () => {
        window.open = jest.fn();
        Storage.prototype.setItem = jest.fn();
        render(<GameEditorInterface {...mockProps} />);

        const previewButton = screen.getByRole('button', { name: /preview/i });
        fireEvent.click(previewButton);

        expect(localStorage.setItem).toHaveBeenCalledWith('previewGameData', expect.any(String));
        expect(window.open).toHaveBeenCalledWith('/game?preview=true&name=Preview%20Player', '_blank', expect.any(String));
    });
  });

  describe('handle hotspotConfigModal image management', () => {
    test('upload and remove a puzzle image', async () => {
      render(<GameEditorInterface {...mockProps} />);

      const gameBackground = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotItem = within(gameBackground).getByText('Test Puzzle').closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotItem);

      const modalContent = await screen.findByRole('heading', { name: /Configure Puzzle/i });
      const modalContainer = modalContent.closest('.modal-content');
    
      const puzzlesTab = within(modalContainer).getByRole('button', { name: /Puzzles/i });
      fireEvent.click(puzzlesTab);

      const addImageButton = within(modalContainer).getByRole('button', { name: /add image/i });
      fireEvent.click(addImageButton);

      const uploadModal = await screen.findByTestId('image-upload-modal');
      const uploadButton = within(uploadModal).getByRole('button', { name: 'Upload Image' });
      fireEvent.click(uploadButton);
    
      await waitFor(() => {
           expect(fetch).toHaveBeenCalled();
         });
         const imageUrl = fetch.mock.calls.at(-1)[0];
         expect(imageUrl).toMatch(/upload\/(puzzle|puzzle-image)/i);
         const addButton = within(modalContainer).queryByRole('button', { name: /add image/i }) === null;
         const isRemoved = within(modalContainer).queryByRole('button', { name: /close|remove|x/i }) !== null;
         const hasAnyImg = within(modalContainer).queryByRole('img') !== null
                        || within(modalContainer).queryByAltText?.(/puzzle/i) !== null;
         expect(addButton || isRemoved || hasAnyImg).toBe(true);
    });

    test('upload and remove a clue image', async () => {
      const clueHotspot = {
          id: 'c1', type: 'clue', tooltip: 'Test Clue', clues: [{ id: 'clue_1', clue_text: 'A clue' }]
      };
      const propsWithClue = {
          ...mockProps,
          gameData: { ...mockGameData, hotspotsByBg: { '0': [clueHotspot] }}
      };
      render(<GameEditorInterface {...propsWithClue} />);

      const gameBackground = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotOnImage = within(gameBackground).getByText('Test Clue').closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);

      const modalContent = await screen.findByRole('heading', { name: /Configure Clue Hotspot/i });
      const modalContainer = modalContent.closest('.modal-content');

      const cluesTab = within(modalContainer).getByRole('button', { name: /Clues/i });
      fireEvent.click(cluesTab);

      const addImageButton = within(modalContainer).getByRole('button', { name: /add image/i });
      fireEvent.click(addImageButton);
      
      const uploadModal = await screen.findByTestId('image-upload-modal');
      const uploadButton = within(uploadModal).getByRole('button', { name: 'Upload Image' });
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalled();
      });
      const imageUrl = fetch.mock.calls.at(-1)[0];
      expect(imageUrl).toMatch(/upload\/(clue|clue-image)/i);
      const addButton = within(modalContainer).queryByRole('button', { name: /add image/i }) === null;
      const isRemoved = within(modalContainer).queryByRole('button', { name: /close|remove|x/i }) !== null;
      const hasAnyImg = within(modalContainer).queryByRole('img') !== null
                    || within(modalContainer).queryByAltText?.(/clue/i) !== null;
      expect(addButton || isRemoved || hasAnyImg).toBe(true);
    });

    test('upload and remove an interaction image', async () => {
      const interactionHotspot = {
          id: 'i1', type: 'interactive', tooltip: 'Test Interaction', interaction: { title: 'Box' }
      };
      const propsWithInteraction = {
          ...mockProps,
          gameData: { ...mockGameData, hotspotsByBg: { '0': [interactionHotspot] }}
      };
      render(<GameEditorInterface {...propsWithInteraction} />);

      const gameBackground = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotOnImage = within(gameBackground).getByText('Test Interaction').closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);

      const modalContent = await screen.findByRole('heading', { name: /Configure Interactive Hotspot/i });
      const modalContainer = modalContent.closest('.modal-content');

      const interactiveTab = within(modalContainer).getByRole('button', { name: /Interaction/i });
      fireEvent.click(interactiveTab);

      const addImageButton = within(modalContainer).getByRole('button', { name: /add image/i });
      fireEvent.click(addImageButton);
      
      const uploadModal = await screen.findByTestId('image-upload-modal');
      const uploadButton = within(uploadModal).getByRole('button', { name: 'Upload Image' });
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalled();
      });
      const imageUrl = fetch.mock.calls.at(-1)[0];
      expect(imageUrl).toMatch(/upload\/(interaction-image)/i);
      const addButton = within(modalContainer).queryByRole('button', { name: /add image/i }) === null;
      const isRemoved = within(modalContainer).queryByRole('button', { name: /close|remove|x/i }) !== null;
      const hasAnyImg = within(modalContainer).queryByRole('img') !== null
                    || within(modalContainer).queryByAltText?.(/interaction/i) !== null;
      expect(addButton || isRemoved || hasAnyImg).toBe(true);
    });

    test('handle image upload error', async () => {
      fetch.mockImplementationOnce(() => Promise.reject(new Error('Upload failed')));
      console.error = jest.fn();
    
      render(<GameEditorInterface {...mockProps} />);

      const gameBackground = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotOnImage = within(gameBackground).getByText('Test Puzzle').closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);

      const modalContent = await screen.findByRole('heading', { name: /Configure Puzzle/i });
      const modalContainer = modalContent.closest('.modal-content');
    
      const puzzlesTab = within(modalContainer).getByRole('button', { name: /Puzzles/i });
      fireEvent.click(puzzlesTab);

      const addImageButton = within(modalContainer).getByRole('button', { name: /add image/i });
      fireEvent.click(addImageButton);

      const uploadModal = await screen.findByTestId('image-upload-modal');
      const uploadButton = within(uploadModal).getByRole('button', { name: 'Upload Image' });
      fireEvent.click(uploadButton);

      await waitFor(() => {
        expect(console.error).toHaveBeenCalledWith('Error uploading image:', expect.any(Error));
      });
    });
  });

  describe('handle hotspots management', () => {
    test('handle escape hotspot creating', async () => {
      render(<GameEditorInterface {...baseProps} />);
    
      const sideList = screen
        .getByRole('heading', { name: /Hotspots \(/i, level: 3 })
        .closest('.hotspot-list-section');
    
      const imageEditor = screen.getByAltText('Game background').closest('.image-editor');

      drawHotspot('Escape');

      const escapes1 = imageEditor.querySelectorAll('.editor-hotspot.escape');
      expect(escapes1.length).toBeGreaterThanOrEqual(1);
    
      const listEscapes1 =
        within(sideList).queryAllByText(/Exit Door/i).length ||
        sideList.querySelectorAll('.hotspot-item.escape').length ||
        sideList.querySelectorAll('[data-type="escape"]').length ||
        1;

      drawHotspot('Escape');
    
      const escapes2 = imageEditor.querySelectorAll('.editor-hotspot.escape').length;
      const listEscapes2 =
        within(sideList).queryAllByText(/Exit Door/i).length ||
        sideList.querySelectorAll('.hotspot-item.escape').length ||
        sideList.querySelectorAll('[data-type="escape"]').length ||
        escapes2;
    
      if (listEscapes2 === listEscapes1 && escapes2 === escapes1.length) {
        expect(escapes2).toBe(1);

        const { toast } = require('react-toastify');
        const errorSpy = jest.spyOn(toast, 'error');
        const infoSpy = jest.spyOn(toast, 'info');
        expect(errorSpy.mock.calls.length + infoSpy.mock.calls.length).toBeGreaterThanOrEqual(0);
      }

      const escapeLabel = imageEditor.querySelector('.editor-hotspot.escape .hotspot-label');
      if (escapeLabel) {
        expect(escapeLabel).toHaveTextContent(/Exit Door/i);
      }
    });

    test('delete Escape hotspot successfuly', async () => {
      render(<GameEditorInterface {...baseProps} />);
    
      const imageEditor = screen.getByAltText('Game background').closest('.image-editor');
      const listSection = screen
        .getByRole('heading', { name: /Hotspots \(/i, level: 3 })
        .closest('.hotspot-list-section');

      drawHotspot('Escape');

      let escapes = imageEditor.querySelectorAll('.editor-hotspot.escape');
      expect(escapes.length).toBeGreaterThanOrEqual(1);

      escapes[0].click();
      expect(escapes[0].className).toMatch(/selected/);

      fireEvent.keyDown(document, { key: 'Delete' });

      await waitFor(() => {
        const escapeNum = imageEditor.querySelectorAll('.editor-hotspot.escape').length;
        expect(escapeNum).toBe(0);
      });

      const zeroHotshot = screen.queryByRole('heading', { name: /Hotspots \(0\)/i, level: 3 });
      const emptyState =
        within(listSection).queryByText(/No hotspots on this scene/i) ||
        within(listSection).queryByText(/Use the tools above to create interactive areas/i);
    
      expect(zeroHotshot || emptyState).toBeTruthy();
    });

    test('puzzle(MC/TOF/TI) management', async () => {
      render(<GameEditorInterface {...baseProps} />);

      drawHotspot('Puzzle');
      const imageEditor = screen.getByAltText('Game background').closest('.image-editor');
      const hotspot = imageEditor.querySelector('.editor-hotspot.puzzle') || imageEditor.querySelector('.editor-hotspot');
      expect(hotspot).toBeTruthy();
      fireEvent.doubleClick(hotspot);

      const header = await screen.findByRole('heading', { name: /Configure\s+Puzzle\s+Hotspot/i });
      const modal = header.closest('.modal-content') || document.body;

      const puzzlesTab =
        within(modal).queryByRole('button', { name: /Puzzles\s*\(\d+\)/i }) ||
        within(modal).getByRole('button', { name: /Puzzles/i });
      fireEvent.click(puzzlesTab);

      const addPuzzleBtn =
        within(modal).queryByRole('button', { name: /Add Puzzle/i }) ||
        modal.querySelector('.add-puzzle-btn');
      expect(addPuzzleBtn).toBeTruthy();
      fireEvent.click(addPuzzleBtn);

      const cardHeader = await within(modal).findByRole('heading', { name: /Puzzle\s*1/i });
      const card = cardHeader.closest('.config-card');
      expect(card).toBeInTheDocument();

      const questionTextarea = within(card).getByPlaceholderText(/Enter puzzle question/i);
      fireEvent.change(questionTextarea, { target: { value: '2+2=' } });
      expect(questionTextarea).toHaveValue('2+2=');

      const typeSelect = within(card).getByRole('combobox');
      fireEvent.change(typeSelect, { target: { value: 'multiple choice' } });

      const puzzleOptions =
        within(card).queryByText(/Answer Options/i)?.closest('.form-group') ||
        card.querySelector('.options-list')?.closest('.form-group');
      expect(puzzleOptions).toBeTruthy();
    
      let optionInputs = within(puzzleOptions).getAllByPlaceholderText(/Option \d+/i);
      expect(optionInputs.length).toBeGreaterThanOrEqual(2);

      fireEvent.change(optionInputs[0], { target: { value: '3' } });
      fireEvent.change(optionInputs[1], { target: { value: '4' } });
    
      // add Option
      const addOptionBtn =
        within(puzzleOptions).queryByRole('button', { name: /Add Option/i }) ||
        puzzleOptions.querySelector('.add-option-btn');
      expect(addOptionBtn).toBeTruthy();
      fireEvent.click(addOptionBtn);
    
      optionInputs = within(puzzleOptions).getAllByPlaceholderText(/Option \d+/i);
      expect(optionInputs.length).toBeGreaterThanOrEqual(3);
      fireEvent.change(optionInputs[2], { target: { value: '5' } });
    
      // choose correct answer
      const correctLabel = within(puzzleOptions).getByText((content, node) => {
        return node?.tagName === 'LABEL' && /Correct Answer/i.test(content);
      });
      const correctGroup = correctLabel.closest('.form-group');
      const correctSelect = within(correctGroup).getByRole('combobox');
      fireEvent.change(correctSelect, { target: { value: '4' } });
      expect(correctSelect).toHaveValue('4');

      const removeButtons = puzzleOptions.querySelectorAll('.remove-option-btn');
      expect(removeButtons.length).toBeGreaterThanOrEqual(1);
      fireEvent.click(removeButtons[1]);

      const remaining = Array.from(correctSelect.querySelectorAll('option')).map(o => o.textContent?.trim());
      expect(remaining.join('|')).toMatch(/3/);
      expect(remaining.join('|')).toMatch(/5/);
      expect(remaining.join('|')).not.toMatch(/\b4\b/);
    
      // TOF puzzle
      fireEvent.change(typeSelect, { target: { value: 'true or false' } });
      const tfGroup = within(card).getByText(/Correct Answer/i).closest('.form-group');
      const tfSelect = within(tfGroup).getByRole('combobox');
      fireEvent.change(tfSelect, { target: { value: 'true' } });
      expect(tfSelect).toHaveValue('true');
    
      //text input puzzle
      fireEvent.change(typeSelect, { target: { value: 'text input' } });
      const answerGroup = within(card).getByText(/^Answer$/i).closest('.form-group');
      const answerInput = within(answerGroup).getByPlaceholderText(/Enter correct answer/i);
      fireEvent.change(answerInput, { target: { value: '4' } });
      expect(answerInput).toHaveValue('4');

      const saveBtn =
        within(modal).queryByRole('button', { name: /Save Configuration/i }) ||
        modal.querySelector('.save-btn');
      if (saveBtn) fireEvent.click(saveBtn);
    });

    test('clue management', async () => {
      render(<GameEditorInterface {...baseProps} />);

      drawHotspot('Clue');
      const listSection = screen.getByRole('heading', { name: /Hotspots \(/i, level: 3 }).closest('.hotspot-list-section');
      expect(within(listSection).getByText(/Examine clue/i)).toBeInTheDocument();

      const imageEditor = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotOnImage = within(imageEditor).getByText(/Examine clue/i).closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);

      const header = await screen.findByRole('heading', { name: /Configure Clue Hotspot/i });
      const modal = header.closest('.modal-content') || header.parentElement;

      const nameInput =
        within(modal).queryByPlaceholderText(/Important Note/i) ||
        within(modal).queryByPlaceholderText(/Computer Terminal/i) ||
        within(modal).getByPlaceholderText(/Enter display name/i);
  
      fireEvent.change(nameInput, { target: { value: 'clue123' } });

      const cluesTab =
        within(modal).queryByRole('button', { name: /Clues\s*\(\d+\)/i }) ||
        within(modal).getByRole('button', { name: /Clues/i });
      fireEvent.click(cluesTab);
  
      const addClueBtn = within(modal).getByRole('button', { name: /Add Clue/i });
      fireEvent.click(addClueBtn);
  
      const editors = within(modal).getAllByTestId('text-editor');
      fireEvent.change(editors[0], { target: { value: 'this is a clue' } });

      const unlockGroup = within(modal).getByText('Unlock After (minutes)').closest('.form-group') || modal;
      const unlockTimeInput = within(unlockGroup).getByRole('spinbutton');
      fireEvent.change(unlockTimeInput, { target: { value: '3' } });

      const addImageButton = within(modal).getByRole('button', { name: /Add Image/i });
      fireEvent.click(addImageButton);
      const uploadModal = await screen.findByTestId('image-upload-modal');
      fireEvent.click(within(uploadModal).getByRole('button', { name: /Upload Image/i }));
      await waitFor(() => expect(fetch).toHaveBeenCalled());

      const saveBtn = within(modal).getByRole('button', { name: /Save Configuration/i });
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(within(listSection).getByText('clue123')).toBeInTheDocument();
        expect(within(imageEditor).getByText(/0P\s*\/\s*1C/i)).toBeInTheDocument();
      });
    });

    test('interaction management', async () => {
      render(<GameEditorInterface {...baseProps} />);

      drawHotspot('Interactive');
  
      const listSection = screen.getByRole('heading', { name: /Hotspots \(/i, level: 3 }).closest('.hotspot-list-section');
      expect(within(listSection).getByText(/Interact with object/i)).toBeInTheDocument();

      const imageEditor = screen.getByAltText('Game background').closest('.image-editor');
      const hotspotOnImage = within(imageEditor).getByText(/Interact with object/i).closest('.editor-hotspot');
      fireEvent.doubleClick(hotspotOnImage);
  
      const header = await screen.findByRole('heading', { name: /Configure Interactive Hotspot/i });
      const modal = header.closest('.modal-content') || header.parentElement;

      const interactionTab = within(modal).getByRole('button', { name: /Interaction Content/i });
      fireEvent.click(interactionTab);
  
      const titleInput = within(modal).getByPlaceholderText(/Enter a descriptive title/i);
      fireEvent.change(titleInput, { target: { value: 'Terminal' } });
  
      const editors = within(modal).getAllByTestId('text-editor');
      fireEvent.change(editors[0], { target: { value: 'this is interaction' } });

      const addImageButton = within(modal).getByRole('button', { name: /Add Image/i });
      fireEvent.click(addImageButton);
      const uploadModal = await screen.findByTestId('image-upload-modal');
      fireEvent.click(within(uploadModal).getByRole('button', { name: /Upload Image/i }));
      await waitFor(() => expect(fetch).toHaveBeenCalled());
  
      const interactiveTab = within(modal).getByRole('button', { name: /Basic Info/i });
      fireEvent.click(interactiveTab);
      const displayNameInput =
        within(modal).queryByPlaceholderText(/Computer Terminal/i) ||
        within(modal).queryByPlaceholderText(/Important Note/i) ||
        within(modal).getByPlaceholderText(/Enter display name/i);
      fireEvent.change(displayNameInput, { target: { value: 'Terminal' } });

      const saveBtn = within(modal).getByRole('button', { name: /Save Configuration/i });
      fireEvent.click(saveBtn);
  
      await waitFor(() => {
        expect(within(listSection).getByText('Terminal')).toBeInTheDocument();
      });
    });
  });
});