import React, { useState, useEffect } from 'react';
import GameEditorInterface from '../components/dashboard/GameEditorInterface';
import api from '../utils/api';
import '../components/dashboard/GameEditorInterface.css';

// transform template data to initial data
const transformTemplate = (template, initialData = {}) => {
  const backgrounds = template.backgrounds.map(bg => bg.image_path);
  const backgroundNames = {};
  const hotspotsByBg = {};

  const bgIdToIndex = {};
  template.backgrounds.forEach((bg, index) => {
    bgIdToIndex[bg.id] = index;
  });

  template.backgrounds.forEach((bg, index) => {
    backgroundNames[index] = bg.scene_name || `Scene ${index + 1}`;
    hotspotsByBg[index] = (bg.hotspots || []).map(hs => {
      let targetSceneIndex = '';
      if (hs.type === 'navigation' && hs.target_room_id) {
        const targetIndex = bgIdToIndex[hs.target_room_id];
        if (targetIndex !== undefined) {
          targetSceneIndex = targetIndex.toString();
        }
      }

      return {
        id: `template_${hs.id}`,
        x: hs.x,
        y: hs.y,
        width: hs.width,
        height: hs.height,
        type: hs.type,
        tooltip: hs.tooltip || '',
        targetScene: targetSceneIndex,
        puzzles: hs.puzzle ? [hs.puzzle] : [],
        clues: hs.clue ? [hs.clue] : [],
        interaction: hs.interaction || null,
        required_puzzles: hs.required_puzzles ?? null,
        escape_message: hs.escape_message ?? null
      };
    });
  });

  return {
    ...initialData,
    backgrounds,
    backgroundNames,
    hotspotsByBg,
  };
};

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

        // Load template data
        if (initialData.templateId) {
          try {
            const template = await api.get(`/game-templates/${initialData.templateId}`);
            initialData = transformTemplate(template, initialData);
          } catch (err) {
            setError('Failed to load game template.');
            setLoading(false);
            return;
          }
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

                hotspotsByBg[index.toString()] = (scene.hotspots || []).map(hotspot => {
                  const puzzle = roomData.puzzles?.find(p => p.id === hotspot.puzzle_id);
                  const clue = roomData.clues?.find(c => c.id === hotspot.clue_id);
                  const interaction = roomData.interactions?.find(i => i.id === hotspot.interaction_id);

                  // Convert target_room_id back to scene index for editor
                  let targetSceneIndex = '';
                  if (hotspot.target_room_id && hotspot.type === 'navigation') {
                    const targetScene = roomData.scenes.find(s => s.background_id === hotspot.target_room_id);
                    if (targetScene) {
                      targetSceneIndex = roomData.scenes.indexOf(targetScene).toString();
                    }
                  }

                  return {
                    id: hotspot.id,
                    x: hotspot.x,
                    y: hotspot.y,
                    width: hotspot.width,
                    height: hotspot.height,
                    type: hotspot.type,
                    tooltip: hotspot.tooltip || '',
                    targetScene: targetSceneIndex,
                    puzzles: puzzle ? [puzzle] : [],
                    clues: clue ? [clue] : [],
                    interaction: interaction || null,
                    required_puzzles: hotspot.required_puzzles ?? null,
                    escape_message: hotspot.escape_message ?? null
                  };
                });
              });

              initialData = {
                ...initialData,
                backgrounds,
                backgroundNames,
                hotspotsByBg,
                backgroundIdMapping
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

      // Convert hotspot field names for backend compatibility
      const convertedHotspotsByBg = {};
      for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
        convertedHotspotsByBg[bgIndex] = (hotspots || []).map(hotspot => ({
          ...hotspot,
          // Convert frontend field names to backend expected names
          requiredPuzzles: hotspot.required_puzzles,
          escapeMessage: hotspot.escape_message,
          // Remove frontend-specific fields that aren't needed by backend
          required_puzzles: undefined,
          escape_message: undefined
        }));
      }


      // Prepare the payload
      const payload = {
        name: completeGameData.title || 'Untitled Game',
        description: completeGameData.description || '',
        is_active: true,
        category: completeGameData.category || 'Mystery',
        level: completeGameData.level || 'Beginner',
        time_limit: gameData.time_limit,
        expected_participants: completeGameData.expected_participants || 25,
        backgrounds: (completeGameData.backgrounds || []).filter(bg =>
          bg && typeof bg === 'string' && bg !== 'uploading...'
        ),
        background_names: completeGameData.backgroundNames || {},
        hotspots_by_bg: convertedHotspotsByBg
      };


      let resultRoom;
      if (isEditMode) {
        try {
          // Update existing room
          resultRoom = await api.updateRoom(completeGameData.roomId, payload);
          
          // Use the roomId from completeGameData for puzzle and clue creation
          resultRoom = { ...resultRoom, id: completeGameData.roomId };
        } catch (error) {
          console.error('Failed to update room:', error);
          throw error;
        }
      } else {
        resultRoom = await api.createRoom(payload);

        const roomData = await api.fetchRoom(resultRoom.id);
        const backgroundIdMapping = {};
        roomData.scenes.forEach((scene, index) => {
          backgroundIdMapping[index.toString()] = scene.background_id;
        });
        completeGameData.backgroundIdMapping = backgroundIdMapping;
      }

      // Fetch the created/updated room data to get the correct background_id mapping
      const roomData = await api.fetchRoom(resultRoom.id);
      const backgroundIdMapping = {};
      const sceneIdMapping = {};

      roomData.scenes.forEach((scene, index) => {
        backgroundIdMapping[index.toString()] = scene.background_id;
        sceneIdMapping[index.toString()] = scene.id;
      });

      completeGameData.backgroundIdMapping = backgroundIdMapping;

      // create puzzles/clues/interactions
      const puzzleIdMapping = {};
      const clueIdMapping = {};
      const interactionIdMapping = {};

      // Collect all puzzles and clues from all hotspots
      for (const hotspots of Object.values(completeGameData.hotspotsByBg || {})) {
        for (const hotspot of hotspots || []) {
          // Handle puzzles
          if (hotspot.puzzles?.length > 0) {
            for (const puzzle of hotspot.puzzles) {
              if (!puzzle.question?.trim() || !puzzle.answer?.trim()) continue;

              const backendType = puzzle.type === 'text input'
                ? 'text'
                : puzzle.type === 'multiple choice'
                  ? 'multiple_choice'
                  : puzzle.type === 'true or false'
                    ? 'true_false'
                    : puzzle.type;

              const formattedOptions =
                backendType === 'multiple_choice'
                  ? puzzle.options?.map(opt =>
                    typeof opt === 'object' ? opt : { text: opt, value: opt }
                  ) || []
                  : backendType === 'true_false'
                    ? [{ text: 'true', value: 'true' }, { text: 'false', value: 'false' }]
                    : null;

              const createdPuzzle = await api.createPuzzle({
                room_id: resultRoom.id,
                type: backendType,
                question: puzzle.question,
                answer: puzzle.answer,
                options: formattedOptions,
                image_path: puzzle.image?.url || puzzle.image_path || puzzle.image_url || null
              });
              puzzleIdMapping[puzzle.id] = createdPuzzle.id;
            }
          }

          // Handle Clues
          if (hotspot.clues?.length > 0) {
            for (const clue of hotspot.clues) {
              if (!clue.clue_text?.trim()) continue;
              const createdClue = await api.createClue({
                room_id: resultRoom.id,
                clue_text: clue.clue_text,
                image_url: clue.image_url || null,
                unlock_time: clue.unlock_time || 0
              });
              clueIdMapping[clue.id] = createdClue.id;
            }
          }

          // Handle interaction
          if (hotspot.interaction?.title && hotspot.interaction.interaction_text) {
            const createdInteraction = await api.createInteraction({
              room_id: resultRoom.id,
              title: hotspot.interaction.title,
              interaction_text: hotspot.interaction.interaction_text,
              image_url: hotspot.interaction.image_url || null
            });
            interactionIdMapping[hotspot.id] = createdInteraction.id;
          }
        }
      }

      // Distinguish the new hotspots
      const newHotspots = [];
      const existingHotspots = [];

      for (const [bgIndex, hotspots] of Object.entries(completeGameData.hotspotsByBg || {})) {
        const realBackgroundId = backgroundIdMapping[bgIndex];
        
        // Skip if no valid background_id mapping found
        if (!realBackgroundId) {
          continue;
        }
        
        for (const hotspot of hotspots || []) {
          const firstPuzzle = hotspot.puzzles?.[0];
          const firstClue = hotspot.clues?.[0];

          let targetRoomId = null;
          if (hotspot.type === 'navigation' && hotspot.targetScene !== '') {
            targetRoomId = completeGameData.backgroundIdMapping?.[hotspot.targetScene.toString()] || null;
          }

          const data = {
            background_id: realBackgroundId,
            x: hotspot.x,
            y: hotspot.y,
            width: hotspot.width,
            height: hotspot.height,
            type: hotspot.type,
            tooltip: hotspot.tooltip || '',
            target_room_id: targetRoomId,
            puzzle_id: firstPuzzle ? puzzleIdMapping[firstPuzzle.id] : null,
            clue_id: firstClue ? clueIdMapping[firstClue.id] : null,
            interaction_id: interactionIdMapping[hotspot.id] || null,
            required_puzzles: hotspot.required_puzzles || null,
            escape_message: hotspot.escape_message || null
          };
          
          // Skip hotspots with invalid data
          if (!data.background_id) {
            continue;
          }

          // In edit mode, all hotspots are new because update_room deletes all existing ones
          if (typeof hotspot.id === 'number' && !completeGameData.templateId && !isEditMode) {
            existingHotspots.push({ id: hotspot.id, data });
          } else {
            newHotspots.push(data);
          }
        }
      }

      // create hotspots
      if (newHotspots.length > 0) {
        await api.createHotspots(newHotspots);
      }

      // update hotspots
      for (const h of existingHotspots) {
        try {
          const dataToUpdate = { ...h.data };

          if (dataToUpdate.type !== 'escape') {
            delete dataToUpdate.required_puzzles;
            delete dataToUpdate.escape_message;
          }

          await api.updateHotspot(h.id, dataToUpdate);
        } catch (error) {
          console.warn(`Failed to update hotspot ${h.id}:`, error);
          // Skip this hotspot and continue with others
        }
      }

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
      console.error('Failed to save game:', err);
      setError(`Failed to ${gameData?.isEdit ? 'update' : 'create'} game: ${err.message}`);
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
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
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