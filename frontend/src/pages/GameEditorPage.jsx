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
    try {
      // Check if this is edit mode
      const isEditMode = completeGameData.isEdit && completeGameData.roomId;
      
      // Prepare the payload
      const payload = {
        name: completeGameData.title,
        description: completeGameData.description,
        is_active: true,
        category: completeGameData.category,
        level: completeGameData.level,
        time_limit: completeGameData.timeLimit,
        backgrounds: completeGameData.backgrounds || [],
        background_names: completeGameData.backgroundNames || {},
        hotspots_by_bg: completeGameData.hotspotsByBg || {}
      };

      let resultRoom;
      if (isEditMode) {
        // Update existing room
        resultRoom = await api.updateRoom(completeGameData.roomId, payload);
      } else {
        // Create new room
        resultRoom = await api.createRoom(payload);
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
      console.error('Failed to create game:', err);
      
      // Send error message to parent window
      if (window.opener) {
        window.opener.postMessage({
          type: gameData?.isEdit ? 'GAME_UPDATED' : 'GAME_CREATED',
          success: false,
          error: err.message,
          timestamp: Date.now()
        }, window.location.origin);
      }
      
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
      />
    </div>
  );
};

export default GameEditorPage;