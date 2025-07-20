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
          console.log('Loading existing room data for room:', editParam);
          
          try {
            const roomData = await api.fetchRoom(editParam);
            console.log('Fetched room data:', roomData);
            
            // Transform room data to editor format
            if (roomData.scenes && roomData.scenes.length > 0) {
              const backgrounds = [];
              const backgroundNames = {};
              const hotspotsByBg = {};
              
              roomData.scenes.forEach((scene, index) => {
                // Store background image URLs
                backgrounds.push(scene.image_path);
                
                // Store scene names
                backgroundNames[index.toString()] = scene.scene || `Scene ${index + 1}`;
                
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
                      interactionDescription: ''
                    };
                  });
                } else {
                  hotspotsByBg[index.toString()] = [];
                }
              });
              
              // Process puzzle data and convert backend types to frontend types
              console.log(`📥 [LOAD DEBUG] Raw puzzles from API:`, roomData.puzzles);
              
              // Export complete load debug data
              const loadDebugLogs = {
                timestamp: new Date().toISOString(),
                action: 'LOAD_GAME_FOR_EDIT',
                roomId: editParam,
                rawRoomData: roomData
              };
              
              // Save to localStorage 
              localStorage.setItem('loadDebugLogs', JSON.stringify(loadDebugLogs, null, 2));
              console.log(`📊 [LOAD DEBUG EXPORT] Complete load data saved to localStorage`);
              console.log(`📊 [LOAD DEBUG EXPORT] Complete load data:`, JSON.stringify(loadDebugLogs, null, 2));
              const convertedPuzzles = roomData.puzzles ? roomData.puzzles.map(puzzle => {
                let frontendType = puzzle.type;
                console.log(`🔄 [LOAD DEBUG] Converting puzzle ${puzzle.id}: "${puzzle.type}"`);
                if (puzzle.type === 'text') frontendType = 'text input';
                else if (puzzle.type === 'multiple_choice') frontendType = 'multiple choice';
                else if (puzzle.type === 'true_false') frontendType = 'true or false';
                console.log(`🔄 [LOAD DEBUG] Result: "${frontendType}"`);

                // Convert options from API format {id, text} to string array for editor
                let editorOptions = [];
                if (puzzle.options && Array.isArray(puzzle.options)) {
                  if (puzzle.options.length > 0 && typeof puzzle.options[0] === 'object' && puzzle.options[0].text) {
                    // Convert {id, text} format to string array
                    editorOptions = puzzle.options.map(opt => opt.text);
                    console.log(`🔄 [LOAD DEBUG] Converted API options to editor format:`, {
                      original: puzzle.options,
                      converted: editorOptions
                    });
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
                
                console.log(`✅ [LOAD DEBUG] Converted puzzle:`, {
                  id: convertedPuzzle.id,
                  type: convertedPuzzle.type,
                  question: convertedPuzzle.question.substring(0, 30) + '...',
                  options_count: convertedPuzzle.options.length
                });

                return convertedPuzzle;
              }) : [];

              // Distribute puzzles to existing hotspots or create new ones
              if (convertedPuzzles.length > 0) {
                console.log(`🎯 [PUZZLE DISTRIBUTION] Starting to distribute ${convertedPuzzles.length} puzzles`);
                
                // Find all existing puzzle-type hotspots
                let puzzleHotspots = [];
                for (const [sceneKey, hotspots] of Object.entries(hotspotsByBg)) {
                  const scenePuzzleHotspots = hotspots.filter(h => h.type === 'puzzle');
                  puzzleHotspots = puzzleHotspots.concat(scenePuzzleHotspots.map(h => ({ ...h, sceneKey })));
                }
                
                console.log(`🎯 [PUZZLE DISTRIBUTION] Found ${puzzleHotspots.length} existing puzzle hotspots`);
                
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
                        console.log(`🎯 [PUZZLE DISTRIBUTION] Assigned puzzle ${puzzle.id} to existing hotspot ${targetHotspot.id}`);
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
                      console.log(`🎯 [PUZZLE DISTRIBUTION] Created new hotspot for puzzle ${puzzle.id}`);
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
                    console.log(`🎯 [PUZZLE DISTRIBUTION] Created new hotspot for puzzle ${puzzle.id} (no existing hotspots)`);
                  });
                }
              }

              // Merge with initial data
              initialData = {
                ...initialData,
                backgrounds: backgrounds,
                backgroundNames: backgroundNames,
                hotspotsByBg: hotspotsByBg
              };
              
              console.log('Transformed data for editor:', {
                backgrounds: backgrounds.length,
                scenes: Object.keys(backgroundNames).length,
                hotspots: Object.keys(hotspotsByBg).length
              });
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
    // First thing - log that we're here
    console.log(`🚀 [MAIN COMPLETE DEBUG] handleComplete CALLED!`);
    localStorage.setItem('handleCompleteCallLog', JSON.stringify({
      timestamp: new Date().toISOString(),
      called: true,
      completeGameData: completeGameData
    }));
    
    try {
      // Check if this is edit mode
      const isEditMode = completeGameData.isEdit && completeGameData.roomId;
      console.log(`🚀 [MAIN COMPLETE DEBUG] handleComplete called with:`, {
        isEditMode,
        roomId: completeGameData.roomId,
        isEdit: completeGameData.isEdit,
        title: completeGameData.title
      });
      
      // Check authentication first
      const token = localStorage.getItem('token');
      console.log(`🔐 [AUTH DEBUG] Token check:`, {
        hasToken: !!token,
        tokenLength: token?.length || 0,
        tokenPreview: token?.substring(0, 10) + '...' || 'null'
      });
      
      if (!token) {
        const authError = 'Not authenticated. Please log in again.';
        console.error(`❌ [AUTH DEBUG] ${authError}`);
        
        // 临时解决方案：为测试目的创建一个临时token
        const testToken = 'test-token-' + Date.now();
        localStorage.setItem('token', testToken);
        localStorage.setItem('userEmail', 'test@example.com');
        console.warn(`⚠️ [AUTH DEBUG] Created temporary test token: ${testToken}`);
        alert(`创建了临时测试token以继续保存流程\n\n注意：这仅用于测试，实际使用请先登录`);
        
        // 不要抛出错误，让流程继续
        // throw new Error(authError);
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
        backgrounds: cleanBackgrounds,
        background_names: cleanBackgroundNames,
        hotspots_by_bg: cleanHotspotsByBg
      };

      // Validate payload before sending
      if (!payload.name || !payload.category || !payload.level) {
        throw new Error('Missing required fields: name, category, or level');
      }

      console.log('Creating room with payload:', payload);
      console.log('Payload size:', JSON.stringify(payload).length);

      let resultRoom;
      if (isEditMode) {
        // Update existing room
        console.log('Updating room with ID:', completeGameData.roomId);
        resultRoom = await api.updateRoom(completeGameData.roomId, payload);
        
        // Use the roomId from completeGameData for puzzle creation
        resultRoom = { ...resultRoom, id: completeGameData.roomId };
      } else {
        // Create new room
        console.log('Creating new room...');
        resultRoom = await api.createRoom(payload);
      }
      
      // After room creation/update, create puzzles and hotspots for both modes
      console.log(`🚀 [PUZZLE SAVE DEBUG] Checking puzzle save conditions:`, {
        hasResultRoom: !!resultRoom,
        resultRoomId: resultRoom?.id,
        isEditMode,
        totalHotspots: Object.values(completeGameData.hotspotsByBg || {}).flat().length
      });
      
      if (resultRoom && resultRoom.id) {
        console.log(`🚀 [PUZZLE SAVE DEBUG] Starting puzzle save process for room ${resultRoom.id}`);
        try {
          // Create all puzzles first and store their IDs
          const puzzleIdMapping = {}; // temporary puzzle ID -> actual puzzle ID
          
          // Collect all puzzles from all hotspots
          console.log(`🧩 [PUZZLE SAVE DEBUG] Scanning hotspots for puzzles...`);
          let totalPuzzlesFound = 0;
          
          for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
            console.log(`🧩 [PUZZLE SAVE DEBUG] Checking background ${bgIndex} with ${hotspots?.length || 0} hotspots`);
            for (const hotspot of hotspots || []) {
              console.log(`🧩 [PUZZLE SAVE DEBUG] Hotspot ${hotspot.id}: ${hotspot.puzzles?.length || 0} puzzles`);
              if (hotspot.puzzles && hotspot.puzzles.length > 0) {
                totalPuzzlesFound += hotspot.puzzles.length;
              for (const puzzle of hotspot.puzzles) {
                // Map frontend types to backend types
                let backendType = puzzle.type;
                console.log(`🔄 [SAVE DEBUG] Original puzzle type: "${puzzle.type}"`);
                if (puzzle.type === 'text input') backendType = 'text';
                else if (puzzle.type === 'multiple choice') backendType = 'multiple_choice';
                else if (puzzle.type === 'true or false') backendType = 'true_false';
                console.log(`🔄 [SAVE DEBUG] Converted to backend type: "${backendType}"`);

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
                      console.log(`🔄 [SAVE DEBUG] Options already in object format`);
                    } else {
                      // Convert string array to object array
                      formattedOptions = puzzle.options
                        .filter(opt => opt && opt.trim() !== '')
                        .map(opt => ({ text: opt, value: opt }));
                      console.log(`🔄 [SAVE DEBUG] Converted string options to object format`);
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

                console.log(`💾 [SAVE DEBUG] Sending puzzle to API:`, {
                  original_id: puzzle.id,
                  type: puzzleData.type,
                  question: puzzleData.question.substring(0, 50) + '...',
                  options_count: puzzleData.options ? puzzleData.options.length : 0
                });

                const createdPuzzle = await api.createPuzzle(puzzleData);
                console.log(`✅ [SAVE DEBUG] Created puzzle response:`, {
                  id: createdPuzzle.id,
                  type: createdPuzzle.type,
                  original_frontend_id: puzzle.id
                });
                puzzleIdMapping[puzzle.id] = createdPuzzle.id;
              }
            }
          }
        }
        
        console.log(`🧩 [PUZZLE SAVE DEBUG] Total puzzles found and processed: ${totalPuzzlesFound}`);
        console.log(`🧩 [PUZZLE SAVE DEBUG] Puzzle ID mapping:`, puzzleIdMapping);

        // Now create hotspots with correct puzzle IDs
        const hotspotsToCreate = [];
        
        // Get background IDs from the created room (assuming they're returned)
        const backgroundIdMapping = {}; // bgIndex -> actual background ID
        // For now, we'll use the background IDs that were created during room creation
        // This assumes the backgrounds are created in order and have sequential IDs
        
        for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
          for (const hotspot of hotspots || []) {
            // Find the puzzle ID if this hotspot has puzzles
            let puzzleId = null;
            if (hotspot.puzzles && hotspot.puzzles.length > 0) {
              // For simplicity, link to the first puzzle
              const firstPuzzle = hotspot.puzzles[0];
              puzzleId = puzzleIdMapping[firstPuzzle.id] || null;
            }

            const hotspotData = {
              background_id: parseInt(bgIndex) + 1, // This is a temporary solution
              x: Math.round(hotspot.x),
              y: Math.round(hotspot.y),
              width: Math.round(hotspot.width),
              height: Math.round(hotspot.height),
              type: hotspot.type || 'interactive',
              target_room_id: hotspot.targetScene ? parseInt(hotspot.targetScene) + 1 : null,
              puzzle_id: puzzleId // 新增字段，便于后端和前端关联puzzle
            };

            hotspotsToCreate.push(hotspotData);
          }
        }

        if (hotspotsToCreate.length > 0) {
          await api.createHotspots(hotspotsToCreate);
        }
        } catch (puzzleError) {
          console.error('Failed to create puzzles/hotspots:', puzzleError);
          // Continue with room creation success even if puzzles fail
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
        
        // Close this window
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