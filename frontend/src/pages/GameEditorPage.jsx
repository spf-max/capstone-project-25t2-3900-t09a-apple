import React, { useState, useEffect } from 'react';
import GameEditorInterface from '../components/dashboard/GameEditorInterface';
import api from '../utils/api';
import '../components/dashboard/GameEditorInterface.css';

const GameEditorPage = () => {
  const [gameData, setGameData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeEditor = async () => {
      try {
        // Try to get data from URL parameters first
        const urlParams = new URLSearchParams(window.location.search);
        const dataParam = urlParams.get('data');
        const editParam = urlParams.get('edit');
        
        let initialData = null;
        
        if (dataParam) {
          // Data from URL parameter
          initialData = JSON.parse(decodeURIComponent(dataParam));
        } else if (editParam) {
          // Editing mode - try to get from editing localStorage
          const storedData = localStorage.getItem('editingGameData');
          if (storedData) {
            initialData = JSON.parse(storedData);
          }
        } else {
          // Fallback to localStorage for create mode
          const storedData = localStorage.getItem('pendingGameData');
          if (storedData) {
            initialData = JSON.parse(storedData);
          }
        }
        
        if (!initialData) {
          setError('No game data found. Please start from the dashboard.');
          setLoading(false);
          return;
        }

        // If editing mode, we need to load existing game data
        if (editParam && initialData.isEdit) {
          try {
            const roomData = await api.fetchRoom(editParam);
            
            // Transform room data to editor format
            if (roomData.scenes && roomData.scenes.length > 0) {
              const backgrounds = [];
              const backgroundNames = {};
              const hotspotsByBg = {};
              const backgroundIdMapping = {}; // bgIndex -> real background_id
              
              roomData.scenes.forEach((scene, index) => {
                // Store background image URLs
                backgrounds.push(scene.image_path);
                
                // Store scene names
                backgroundNames[index.toString()] = scene.scene || `Scene ${index + 1}`;
                
                // Store background ID mapping
                backgroundIdMapping[index.toString()] = scene.background_id;
                
                // Transform hotspots to editor format
                if (scene.hotspots && scene.hotspots.length > 0) {
                  hotspotsByBg[index.toString()] = scene.hotspots.map((hotspot, hIndex) => {
                    // Find target scene index for navigation hotspots
                    let targetScene = '';
                    if (hotspot.target_room_id) {
                      const targetIndex = roomData.scenes.findIndex(s => s.background_id === hotspot.target_room_id);
                      if (targetIndex !== -1) {
                        targetScene = targetIndex.toString();
                      }
                    }
                    
                    return {
                      id: `hotspot_${scene.background_id}_${hIndex}`,
                      x: hotspot.x,
                      y: hotspot.y,
                      width: hotspot.width,
                      height: hotspot.height,
                      type: hotspot.type || 'interactive',
                      tooltip: hotspot.tooltip || 'Click to interact',
                      targetScene: targetScene,
                      // Add default values for other hotspot properties
                      puzzles: [],
                      clues: [],
                      interaction: hotspot.interaction || { title: '', interaction_text: '', image_url: null }
                    };
                  });
                } else {
                  hotspotsByBg[index.toString()] = [];
                }
              });
              
              // Process puzzle data and convert backend types to frontend types
              const convertedPuzzles = roomData.puzzles ? roomData.puzzles.map(puzzle => {
                let frontendType = puzzle.type;
                if (puzzle.type === 'text') frontendType = 'text input';
                else if (puzzle.type === 'multiple_choice') frontendType = 'multiple choice';
                else if (puzzle.type === 'true_false') frontendType = 'true or false';

                // Convert options from API format {id, text} to string array for editor
                let editorOptions = [];
                if (puzzle.options && Array.isArray(puzzle.options)) {
                  if (puzzle.options.length > 0 && typeof puzzle.options[0] === 'object' && puzzle.options[0].text) {
                    // Convert {id, text} format to string array
                    editorOptions = puzzle.options.map(opt => opt.text);
                  } else {
                    // Already in string array format
                    editorOptions = puzzle.options;
                  }
                }

                const convertedPuzzle = {
                  id: puzzle.id.toString(),
                  question: puzzle.question,
                  answer: puzzle.answer,
                  type: frontendType,
                  options: editorOptions
                };

                return convertedPuzzle;
              }) : [];

              const convertedClues = roomData.clues ? roomData.clues.map(clue => ({
                id: clue.id.toString(),
                clue_text: clue.clue_text,
                image_url: clue.image_url || '',
                unlock_time: clue.unlock_time || 0
              })) : [];

              // Distribute puzzles to existing hotspots or create new ones
              if (convertedPuzzles.length > 0) {
                // Find all existing puzzle-type hotspots
                let puzzleHotspots = [];
                for (const [sceneKey, hotspots] of Object.entries(hotspotsByBg)) {
                  const scenePuzzleHotspots = hotspots.filter(h => h.type === 'puzzle');
                  puzzleHotspots = puzzleHotspots.concat(scenePuzzleHotspots.map(h => ({ ...h, sceneKey })));
                }
                
                if (puzzleHotspots.length > 0) {
                  // Distribute puzzles to existing hotspots
                  convertedPuzzles.forEach((puzzle, index) => {
                    if (index < puzzleHotspots.length) {
                      // Assign to existing hotspot
                      const targetHotspot = puzzleHotspots[index];
                      const sceneHotspots = hotspotsByBg[targetHotspot.sceneKey];
                      const hotspotIndex = sceneHotspots.findIndex(h => h.id === targetHotspot.id);
                      
                      if (hotspotIndex !== -1) {
                        sceneHotspots[hotspotIndex].puzzles = [puzzle];
                      }
                    } else {
                      // Create new hotspot for extra puzzles
                      const firstSceneKey = '0';
                      if (!hotspotsByBg[firstSceneKey]) {
                        hotspotsByBg[firstSceneKey] = [];
                      }
                      
                      const newHotspot = {
                        id: `hotspot_puzzle_${puzzle.id}_${Date.now()}`,
                        x: 100 + (index * 120),
                        y: 100 + (index * 50),
                        width: 100,
                        height: 100,
                        type: 'puzzle',
                        tooltip: `Puzzle: ${puzzle.question.substring(0, 30)}...`,
                        targetScene: '',
                        puzzles: [puzzle],
                        clues: [],
                        interactionDescription: ''
                      };
                      
                      hotspotsByBg[firstSceneKey].push(newHotspot);
                    }
                  });
                } else if (backgrounds.length > 0) {
                  // No existing hotspots, create new ones
                  const firstSceneKey = '0';
                  if (!hotspotsByBg[firstSceneKey]) {
                    hotspotsByBg[firstSceneKey] = [];
                  }
                  
                  convertedPuzzles.forEach((puzzle, index) => {
                    const hotspot = {
                      id: `hotspot_puzzle_${puzzle.id}_${Date.now()}_${index}`,
                      x: 100 + (index * 120),
                      y: 100 + (index * 50),
                      width: 100,
                      height: 100,
                      type: 'puzzle',
                      tooltip: `Puzzle: ${puzzle.question.substring(0, 30)}...`,
                      targetScene: '',
                      puzzles: [puzzle],
                      clues: [],
                      interactionDescription: ''
                    };
                    
                    hotspotsByBg[firstSceneKey].push(hotspot);
                  });
                }
              }

              if (convertedClues.length > 0) {
                // Find all existing clue-type hotspots
                let clueHotspots = [];
                for (const [sceneKey, hotspots] of Object.entries(hotspotsByBg)) {
                  const sceneClueHotspots = hotspots.filter(h => h.type === 'clue');
                  clueHotspots = clueHotspots.concat(sceneClueHotspots.map(h => ({ ...h, sceneKey })));
                }
                
                if (clueHotspots.length > 0) {
                  convertedClues.forEach((clue, index) => {
                    if (index < clueHotspots.length) {
                      // Assign to existing hotspot
                      const targetHotspot = clueHotspots[index];
                      const sceneHotspots = hotspotsByBg[targetHotspot.sceneKey];
                      const hotspotIndex = sceneHotspots.findIndex(h => h.id === targetHotspot.id);
                      
                      if (hotspotIndex !== -1) {
                        sceneHotspots[hotspotIndex].clues = [clue];
                      }
                    } else {
                      // Create new hotspot for extra clues
                      const firstSceneKey = '0';
                      if (!hotspotsByBg[firstSceneKey]) {
                        hotspotsByBg[firstSceneKey] = [];
                      }
                      
                      const newHotspot = {
                        id: `hotspot_clue_${clue.id}_${Date.now()}`,
                        x: 250 + (index * 120),
                        y: 100 + (index * 50),
                        width: 100,
                        height: 100,
                        type: 'clue',
                        tooltip: `Clue: ${clue.clue_text.substring(0, 30)}...`,
                        targetScene: '',
                        puzzles: [],
                        clues: [clue],
                        interactionDescription: ''
                      };
                      
                      hotspotsByBg[firstSceneKey].push(newHotspot);
                    }
                  });
                } else if (backgrounds.length > 0) {
                  const firstSceneKey = '0';
                  if (!hotspotsByBg[firstSceneKey]) {
                    hotspotsByBg[firstSceneKey] = [];
                  }
                  
                  convertedClues.forEach((clue, index) => {
                    const hotspot = {
                      id: `hotspot_clue_${clue.id}_${Date.now()}_${index}`,
                      x: 250 + (index * 120),
                      y: 100 + (index * 50),
                      width: 100,
                      height: 100,
                      type: 'clue',
                      tooltip: `Clue: ${clue.clue_text.substring(0, 30)}...`,
                      targetScene: '',
                      puzzles: [],
                      clues: [clue],
                      interactionDescription: ''
                    };
                    
                    hotspotsByBg[firstSceneKey].push(hotspot);
                  });
                }
              }

              // Merge with initial data
              initialData = {
                ...initialData,
                backgrounds: backgrounds,
                backgroundNames: backgroundNames,
                hotspotsByBg: hotspotsByBg,
                backgroundIdMapping: backgroundIdMapping
              };
              
            }
          } catch (error) {
            console.error('Failed to load existing room data:', error);
            // Continue with basic data - user can still edit
          }
        }
        
        // Validate data is recent (within 1 hour)
        const now = Date.now();
        const dataAge = now - (initialData.timestamp || 0);
        const oneHour = 60 * 60 * 1000;
        
        if (dataAge > oneHour) {
          setError('Game data has expired. Please start from the dashboard.');
          setLoading(false);
          return;
        }
        
        setGameData(initialData);
        setLoading(false);
        
      } catch (err) {
        console.error('Failed to initialize game editor:', err);
        setError('Failed to load game data. Please try again.');
        setLoading(false);
      }
    };
    
    initializeEditor();
  }, []);

  const handleBack = () => {
    // Send message to parent window that editor was closed
    if (window.opener) {
      window.opener.postMessage({
        type: 'GAME_EDITOR_CLOSED',
        timestamp: Date.now()
      }, window.location.origin);
    }
    
    // Close the window or navigate back
    if (window.opener) {
      window.close();
    } else {
      window.location.href = '/';
    }
  };

  const handleComplete = async (completeGameData) => {
    try {
      // Check if this is edit mode
      const isEditMode = completeGameData.isEdit && completeGameData.roomId;
      
      // Check authentication first
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Not authenticated. Please log in again.');
      }

      // Clean up the data before sending
      const cleanBackgrounds = (completeGameData.backgrounds || []).filter(bg => 
        bg && typeof bg === 'string' && bg !== 'uploading...'
      );
      
      const cleanBackgroundNames = {};
      Object.keys(completeGameData.backgroundNames || {}).forEach(key => {
        const name = completeGameData.backgroundNames[key];
        if (name && typeof name === 'string') {
          cleanBackgroundNames[key] = name;
        }
      });

      // Clean hotspots data - remove any problematic fields
      const cleanHotspotsByBg = {};
      Object.keys(completeGameData.hotspotsByBg || {}).forEach(bgIndex => {
        const hotspots = completeGameData.hotspotsByBg[bgIndex] || [];
        cleanHotspotsByBg[bgIndex] = hotspots.map(hotspot => ({
          id: hotspot.id,
          x: hotspot.x,
          y: hotspot.y,
          width: hotspot.width,
          height: hotspot.height,
          type: hotspot.type,
          tooltip: hotspot.tooltip,
          action: hotspot.action,
          targetScene: hotspot.targetScene || '',
          // Include escape-specific fields
          requiredPuzzles: hotspot.requiredPuzzles,
          escapeMessage: hotspot.escapeMessage,
          // Note: puzzles and clues will be created separately via API
        }));
      });

      // Prepare the payload - only include fields that backend expects
      const payload = {
        name: completeGameData.title || 'Untitled Game',
        description: completeGameData.description || '',
        is_active: true,
        category: completeGameData.category || 'Mystery',
        level: completeGameData.level || 'Beginner',
        time_limit: gameData.time_limit,
        backgrounds: cleanBackgrounds,
        background_names: cleanBackgroundNames,
        hotspots_by_bg: cleanHotspotsByBg
      };

      // Validate payload before sending
      if (!payload.name || !payload.category || !payload.level) {
        throw new Error('Missing required fields: name, category, or level');
      }

      let resultRoom;
      if (isEditMode) {
        // Update existing room
        resultRoom = await api.updateRoom(completeGameData.roomId, payload);
        
        // Use the roomId from completeGameData for puzzle and clue creation
        resultRoom = { ...resultRoom, id: completeGameData.roomId };
      } else {
        // Create new room
        resultRoom = await api.createRoom(payload);
      }
      
      // After room creation/update, create puzzles, clues and hotspots for both modes
      if (resultRoom && resultRoom.id) {
        try {
          // Create all puzzles first and store their IDs
          const puzzleIdMapping = {}; // temporary puzzle ID -> actual puzzle ID
          
          // Create all clues and store their IDs
          const clueIdMapping = {};
          const interactionIdMapping = {};
          
          // Collect all puzzles and clues from all hotspots
          for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
            for (const hotspot of hotspots || []) {
              // Handle puzzles
              if (hotspot.puzzles && hotspot.puzzles.length > 0) {
                for (const puzzle of hotspot.puzzles) {
                  // Validate puzzle data before processing
                  
                  // Skip puzzles with missing critical data
                  if (!puzzle.question || !puzzle.question.trim()) {
                    continue;
                  }
                  
                  if (!puzzle.answer || !puzzle.answer.trim()) {
                    continue;
                  }
                  
                  // Map frontend types to backend types
                  let backendType = puzzle.type;
                  if (puzzle.type === 'text input') backendType = 'text';
                  else if (puzzle.type === 'multiple choice') backendType = 'multiple_choice';
                  else if (puzzle.type === 'true or false') backendType = 'true_false';

                  // Format options for backend
                  let formattedOptions = null;
                  if (backendType === 'multiple_choice' || backendType === 'true_false') {
                    if (backendType === 'true_false') {
                      formattedOptions = [{ text: 'true', value: 'true' }, { text: 'false', value: 'false' }];
                    } else if (puzzle.options && Array.isArray(puzzle.options)) {
                      // Check if options are already in object format or string format
                      if (puzzle.options.length > 0 && typeof puzzle.options[0] === 'object' && puzzle.options[0].text) {
                        // Already in object format from GameEditorInterface
                        formattedOptions = puzzle.options;
                      } else {
                        // Convert string array to object array
                        formattedOptions = puzzle.options
                          .filter(opt => opt && opt.trim() !== '')
                          .map(opt => ({ text: opt, value: opt }));
                      }
                    }
                  }

                  const puzzleData = {
                    room_id: resultRoom.id,
                    type: backendType,
                    question: puzzle.question || '',
                    answer: puzzle.answer || '',
                    options: formattedOptions
                  };

                  const createdPuzzle = await api.createPuzzle(puzzleData);
                  puzzleIdMapping[puzzle.id] = createdPuzzle.id;
                }
              }

              // Handle clues
              if (hotspot.clues && hotspot.clues.length > 0) {
                for (const clue of hotspot.clues) {
                  // Validate clue data before processing
                  if (!clue.clue_text || !clue.clue_text.trim()) {
                    continue;
                  }

                  const clueData = {
                    room_id: resultRoom.id,
                    clue_text: clue.clue_text,
                    image_url: clue.image_url || null,
                    unlock_time: clue.unlock_time || 0
                  };

                  const createdClue = await api.createClue(clueData);
                  clueIdMapping[clue.id] = createdClue.id;
                }
              }

              // Handle interactions
              if (hotspot.interaction && hotspot.interaction.title && hotspot.interaction.interaction_text) {
                const interactionData = {
                  room_id: resultRoom.id,
                  title: hotspot.interaction.title,
                  interaction_text: hotspot.interaction.interaction_text,
                  image_url: hotspot.interaction.image_url || null
                };
              
                const createdInteraction = await api.createInteraction(interactionData);
                interactionIdMapping[hotspot.id] = createdInteraction.id;
              }
            }
          }

          // Now create hotspots with correct puzzle and clue IDs
          const hotspotsToCreate = [];
          
          // Use the backgroundIdMapping from the loaded data, or fallback for create mode
          const realBackgroundIdMapping = completeGameData.backgroundIdMapping || {};
          
          for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
            for (const hotspot of hotspots || []) {
              // Find the puzzle ID if this hotspot has puzzles
              let puzzleId = null;
              if (hotspot.puzzles && hotspot.puzzles.length > 0) {
                // For simplicity, link to the first puzzle
                const firstPuzzle = hotspot.puzzles[0];
                puzzleId = puzzleIdMapping[firstPuzzle.id] || null;
              }

              // Find the clue ID if this hotspot has clues
              let clueId = null;
              if (hotspot.clues && hotspot.clues.length > 0) {
                // For simplicity, link to the first clue
                const firstClue = hotspot.clues[0];
                clueId = clueIdMapping[firstClue.id] || null;
              }

              // Use real background ID from mapping, or fallback to bgIndex + 1 for create mode
              const realBackgroundId = realBackgroundIdMapping[bgIndex] || (parseInt(bgIndex) + 1);

              const hotspotData = {
                background_id: realBackgroundId,
                x: Math.round(hotspot.x),
                y: Math.round(hotspot.y),
                width: Math.round(hotspot.width),
                height: Math.round(hotspot.height),
                type: hotspot.type || 'interactive',
                target_room_id: hotspot.targetScene ? parseInt(hotspot.targetScene) + 1 : null,
                puzzle_id: puzzleId,
                clue_id: clueId,
                interaction_id: interactionIdMapping[hotspot.id]
              };

              hotspotsToCreate.push(hotspotData);
            }
          }

          if (hotspotsToCreate.length > 0) {
            await api.createHotspots(hotspotsToCreate);
          }
        } catch (puzzleClueError) {
          console.error('Failed to create puzzles/clues/hotspots:', puzzleClueError);
          // Continue with room creation success even if puzzles/clues fail
        }
      }
      
      // Send success message to parent window
      if (window.opener) {
        window.opener.postMessage({
          type: isEditMode ? 'GAME_UPDATED' : 'GAME_CREATED',
          success: true,
          gameData: resultRoom,
          timestamp: Date.now()
        }, window.location.origin);
        
        window.close();
      } else {
        // If no parent window, navigate to dashboard
        window.location.href = '/';
      }
      
    } catch (err) {
      console.error('Failed to create game - Full error:', err);
      console.error('Error message:', err.message);
      console.error('Error response:', err.response);
      
      let errorMessage = err.message;
      if (err.response && err.response.data) {
        console.error('Backend error details:', err.response.data);
        errorMessage = err.response.data.detail || err.response.data.message || err.message;
      }
      
      // Send error message to parent window
      if (window.opener) {
        window.opener.postMessage({
          type: gameData?.isEdit ? 'GAME_UPDATED' : 'GAME_CREATED',
          success: false,
          error: errorMessage,
          timestamp: Date.now()
        }, window.location.origin);
      }
      
      setError(`Failed to ${gameData?.isEdit ? 'update' : 'create'} game: ${errorMessage}`);
    }
  };

  // Handle window beforeunload to clean up
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (window.opener) {
        window.opener.postMessage({
          type: 'GAME_EDITOR_CLOSED',
          timestamp: Date.now()
        }, window.location.origin);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: '#f8fafc'
      }}>
        <div style={{
          textAlign: 'center',
          color: '#4a5568'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e2e8f0',
            borderTop: '4px solid #3182ce',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          Loading Game Editor...
        </div>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: '#f8fafc'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '40px',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          maxWidth: '400px'
        }}>
          <div style={{
            fontSize: '48px',
            marginBottom: '16px'
          }}>⚠️</div>
          <h2 style={{
            margin: '0 0 12px 0',
            color: '#e53e3e',
            fontSize: '18px'
          }}>Error</h2>
          <p style={{
            margin: '0 0 20px 0',
            color: '#4a5568',
            lineHeight: '1.5'
          }}>{error}</p>
          <button
            onClick={handleBack}
            style={{
              padding: '10px 20px',
              background: '#3182ce',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      overflow: 'hidden',
      background: '#f8fafc'
    }}>
      <GameEditorInterface
        gameData={gameData}
        onBack={handleBack}
        onComplete={handleComplete}
        key={gameData?.timestamp || 'default'}
      />
    </div>
  );
};

export default GameEditorPage;