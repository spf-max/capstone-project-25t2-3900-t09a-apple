import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-object-url');

describe('GameEditorInterface', () => {
  const mockGameData = {
    title: 'Test Game',
    description: 'Test Description',
    category: 'Mystery',
    level: 'Beginner',
    time_limit: 3600,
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
    
    expect(screen.getByText('Test Game')).toBeInTheDocument();
  });

  test('renders back button', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const backButton = screen.getByText('Back');
    expect(backButton).toBeInTheDocument();
  });

  test('handles back button click', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const backButton = screen.getByText('Back');
    fireEvent.click(backButton);
    
    expect(mockProps.onBack).toHaveBeenCalled();
  });

  test('renders save button', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    // Look for save button
    const saveButton = screen.getByText('Save & Create Game');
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
    const multiSceneData = {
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
      gameData: multiSceneData
    };

    render(<GameEditorInterface {...props} />);
    
    // Should show scene counter
    expect(screen.getByText('1/2')).toBeInTheDocument();
  });

  test('shows preview button', () => {
    render(<GameEditorInterface {...mockProps} />);
    
    const previewButton = screen.getByText('Preview');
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
});