import React, { useState, useEffect, useMemo } from 'react';
import { LogOut, X, Eye, Lightbulb, ArrowLeft, ArrowRight, Volume2, VolumeX, RotateCcw, Settings, Maximize } from 'lucide-react';
import GameViewport from './GameViewport';
import HotspotSystem from './HotspotSystem';
import NavigationTransition, { SceneTransition, LoadingTransition } from './NavigationTransition';
import VisualFeedback, { ParticleEffect, RippleEffect, FloatingText, HoverGlow } from './VisualFeedback';
import GameTimer from './GameTimer';
import TimerWarning from './TimerWarning';
import './GameInterface.css';
import MultipleChoiceModal from '../modals/MultipleChoiceModal';
import TrueOrFalseModal from '../modals/TrueOrFalseModal';
import TextInputModal from '../modals/InputTextModal';
import ClueModal from '../modals/ClueModal';
import InteractionModal from '../modals/InteractionModal';
import PersonalResults from './PersonalResults';

import clueImage from '../../assets/clue-background/clueBackground2.png'
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';

const GameInterface = ({ session, onLeaveRoom }) => {
  const { user, refreshUserProfile } = useAuth();
  // State for controlling the leave confirmation dialog
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);

  // Game state management
  const [currentScene, setCurrentScene] = useState(0); // Changed to use index for preview data
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inventory, setInventory] = useState([]);
  const [discoveredClues, setDiscoveredClues] = useState([]);
  const [gameProgress, setGameProgress] = useState(0);
  const [solvedPuzzles, setSolvedPuzzles] = useState([]);

  // Interaction modal state
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState({ type: '', title: '', content: '', hotspot: null });
  const [showEscapeModal, setShowEscapeModal] = useState(false);

  const [showMCModal, setShowMCModal] = useState(false);
  const [showTOFModal, setShowTOFModal] = useState(false);
  const [showTIModal, setShowTIModal] = useState(false);
  const [currentPuzzle, setCurrentPuzzle] = useState(null);
  const [attemptCount, setAttemptCount] = useState({});

  const [showClueModal, setShowClueModal] = useState(false);
  const [clueContent, setClueContent] = useState({ content: "", image: null });
  const [elapsedTime, setElapsedTime] = useState(0);
  const [clueUnlockTime, setClueUnlockTime] = useState(0);

  const [interaction, setInteraction] = useState({ title: '', content: '', image: null });
  const [showInteractionModal, setShowInteractionModal] = useState(false);
  
  // Personal results modal state
  const [showPersonalResults, setShowPersonalResults] = useState(false);
  
  // Game timing tracking
  const [gameStartTime, setGameStartTime] = useState(Date.now());
  const [gameDataSaved, setGameDataSaved] = useState(false);
  const [finalCompletionTime, setFinalCompletionTime] = useState(null);

  // Visual feedback state
  const [activeEffects, setActiveEffects] = useState([]);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });

  // Control states
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Timer states
  const [timeLimit, setTimeLimit] = useState(session.gameData.time_limit);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [timerWarnings, setTimerWarnings] = useState([]);
  const [isGameEnded, setIsGameEnded] = useState(false);

  // Development mode state - disabled
  // const [showHotspotHelper, setShowHotspotHelper] = useState(false);
  // const [isDevelopmentMode, setIsDevelopmentMode] = useState(process.env.NODE_ENV === 'development');

  // Helper function to assign random hotspot types for visual variety
  const getRandomHotspotType = (index) => {
    const types = ['interactive', 'clue', 'puzzle', 'navigation', 'escape'];
    return types[index % types.length];
  };

  // Helper function to remove duplicate/overlapping hotspots
  const removeDuplicateHotspots = (hotspots) => {
    const deduplicatedHotspots = [];
    const threshold = 5; // 5% tolerance for position differences

    hotspots.forEach((hotspot, index) => {
      const isDuplicate = deduplicatedHotspots.some(existing => {
        const xDiff = Math.abs(existing.x - hotspot.x);
        const yDiff = Math.abs(existing.y - hotspot.y);
        const widthDiff = Math.abs(existing.width - hotspot.width);
        const heightDiff = Math.abs(existing.height - hotspot.height);

        // Check if positions and sizes are very similar (within threshold)
        return xDiff <= threshold &&
          yDiff <= threshold &&
          widthDiff <= threshold &&
          heightDiff <= threshold &&
          existing.type === hotspot.type;
      });

      if (!isDuplicate) {
        deduplicatedHotspots.push(hotspot);
      } else {
      }
    });

    return deduplicatedHotspots;
  };

  // Get game scenes - either from preview data or default sample data
  const getGameScenes = () => {
    // Check if we have game data from the API (both preview and regular mode)
    if (session?.gameData?.scenes) {
      const { scenes } = session.gameData;

      // If we have scenes, convert API scenes to game interface format
      if (scenes.length > 0) {
        const gameScenes = {};

        // Create a mapping from background_id to scene index
        const backgroundIdToIndex = {};
        scenes.forEach((scene, index) => {
          backgroundIdToIndex[scene.background_id] = index;
        });

        // Get available puzzles from the game data
        const puzzles = session.gameData.puzzles || [];
        let puzzleIndex = 0;

        scenes.forEach((scene, index) => {

          // Remove duplicate/overlapping hotspots
          const originalHotspots = scene.hotspots || [];
          const deduplicatedHotspots = removeDuplicateHotspots(originalHotspots);

          if (originalHotspots.length !== deduplicatedHotspots.length) {
          }

          // Use the image path from the API, with fallback for legacy blob URLs
          let imageUrl = scene.image_path;

          // Only fallback to default images if the URL is a blob URL (legacy data)
          if (imageUrl.startsWith('blob:')) {
            imageUrl = index === 0 ? '/images/escape-room/Lab1.png' : '/images/escape-room/Lab2.png';
          }

          gameScenes[index] = {
            id: index.toString(),
            name: scene.scene || `Scene ${index + 1}`,
            image: imageUrl,
            hotspots: deduplicatedHotspots.map((h, hIndex) => {
              const hasTarget = (h.target_room_id !== null && h.target_room_id !== undefined);

              // Determine action based on hotspot type
              let action;
              if (h.type === 'escape') {
                action = 'escape';
              } else if (h.type === 'navigation' || hasTarget) {
                action = 'navigate';
              } else if (h.type === 'puzzle') {
                action = 'puzzle';
              } else if (h.type === 'clue') {
                action = 'clue';
              } else {
                action = 'interact';
              }

              // Map target_room_id to the correct scene index
              let targetScene = undefined;
              if (hasTarget) {
                // target_room_id now contains the background_id of the target scene
                const targetIndex = scenes.findIndex(s => s.background_id === h.target_room_id);

                if (targetIndex !== -1) {
                  targetScene = String(targetIndex);
                }
              }

              // Assign puzzle to interactive hotspots if available
              let puzzleData = [];
              if (h.puzzle_id && puzzles.length > 0) {
                const matchedPuzzle = puzzles.find(p => String(p.id) === String(h.puzzle_id));
                if (matchedPuzzle) {
                  let frontendType = matchedPuzzle.type;
                  if (matchedPuzzle.type === 'text') frontendType = 'text input';
                  else if (matchedPuzzle.type === 'multiple_choice') frontendType = 'multiple choice';
                  else if (matchedPuzzle.type === 'true_false') frontendType = 'true or false';
                  puzzleData = [{ 
                    ...matchedPuzzle, 
                    type: frontendType,
                    image: matchedPuzzle.image_path || matchedPuzzle.image_url || matchedPuzzle.image
                  }];
                }
              } else if (!hasTarget && puzzleIndex < puzzles.length) {
                // Convert backend puzzle type to frontend type for correct modal display
                const originalPuzzle = puzzles[puzzleIndex];
                let frontendType = originalPuzzle.type;
                if (originalPuzzle.type === 'text') frontendType = 'text input';
                else if (originalPuzzle.type === 'multiple_choice') frontendType = 'multiple choice';
                else if (originalPuzzle.type === 'true_false') frontendType = 'true or false';

                const convertedPuzzle = {
                  ...originalPuzzle,
                  type: frontendType,
                  image: originalPuzzle.image_path || originalPuzzle.image_url || originalPuzzle.image
                };

                puzzleData = [convertedPuzzle];
                puzzleIndex++;
              } else {
              }

              // Set default tooltip based on type
              let defaultTooltip = 'Click to interact';
              if (h.type === 'escape') {
                defaultTooltip = 'Exit Door';
              } else if (h.type === 'navigation') {
                defaultTooltip = 'Go to another area';
              } else if (h.type === 'puzzle') {
                defaultTooltip = 'Solve puzzle';
              } else if (h.type === 'clue') {
                defaultTooltip = 'Examine clue';
              }

              const interactionData = session.gameData.interactions?.find(i => String(i.id) === String(h.interaction_id)) || null;
              const hotspotResult = {
                id: `hotspot_${scene.background_id}_${hIndex}`,
                x: h.x,
                y: h.y,
                width: h.width,
                height: h.height,
                type: h.type || getRandomHotspotType(hIndex),
                tooltip: h.tooltip || defaultTooltip,
                action: action,
                targetScene: targetScene,
                puzzles: puzzleData,
                clue_id: h.clue_id,
                required_puzzles: h.required_puzzles,
                escape_message: h.escape_message,
                interaction: interactionData
              };
              return hotspotResult;
            }) || []
          };
        });

        return gameScenes;
      }
      // If scenes array is empty, fall through to default scenes
    } else if (session?.isPreview && session?.gameData) {
      // Game Editor preview mode - old format
      const { backgrounds, backgroundNames, hotspotsByBg } = session.gameData;

      if (backgrounds && backgrounds.length > 0) {
        const scenes = {};

        backgrounds.forEach((bgUrl, index) => {
          // Process hotspots to ensure they have proper action properties
          const processedHotspots = (hotspotsByBg?.[index] || []).map(hotspot => {
            // If hotspot already has an action, use it; otherwise derive from type
            if (!hotspot.action) {
              hotspot.action = hotspot.type === 'navigation' ? 'navigate' :
                hotspot.type === 'puzzle' ? 'puzzle' :
                  hotspot.type === 'clue' ? 'clue' :
                    hotspot.type === 'escape' ? 'escape' :
                      hotspot.type === 'interactive' ? 'interact' : 'interact';
            }
            
            // Fix invalid targetScene values for navigation hotspots
            if (hotspot.type === 'navigation' && hotspot.targetScene !== undefined) {
              const targetIndex = Number(hotspot.targetScene);
              // If targetScene is out of bounds, reset it to a valid scene or disable the hotspot
              if (targetIndex >= backgrounds.length || targetIndex < 0) {
                // Set to first available scene or mark as invalid
                hotspot.targetScene = backgrounds.length > 1 ? (index === 0 ? 1 : 0) : null;
                if (hotspot.targetScene === null) {
                  hotspot.action = 'interact'; // Change to interaction if no valid target
                  hotspot.tooltip = 'Invalid navigation target';
                }
              }
            }
            
            return hotspot;
          });

          scenes[index] = {
            id: index.toString(),
            name: backgroundNames?.[index] || `Scene ${index + 1}`,
            image: bgUrl,
            hotspots: processedHotspots
          };
        });
        
        return scenes;
      }
      // If no backgrounds, fall through to default scenes
    }
    // Default sample scenes for non-preview mode
    return {
      0: {
        id: '0',
        name: 'Laboratory Entrance',
        image: '/images/escape-room/Lab1.png',
        hotspots: [
          { id: 'hotspot_1751508376403', x: 54.8, y: 40.4, width: 6.2, height: 10.4, type: 'navigation', tooltip: 'Enter to main laboratory', action: 'navigate', targetScene: '1' },
          { id: 'hotspot_1751508427706', x: 31, y: 74.1, width: 5.6, height: 7.3, type: 'puzzle', tooltip: 'Coffer', action: 'puzzle' },
          { id: 'hotspot_1751508460183', x: 4.2, y: 37, width: 6.2, height: 9.4, type: 'clue', tooltip: 'Bookshelf', action: 'clue' },
          { id: 'hotspot_1751508499801', x: 70.7, y: 41.1, width: 6.1, height: 7.3, type: 'puzzle', tooltip: 'Password lock', action: 'puzzle' },
          { id: 'hotspot_1751508537995', x: 16.1, y: 49.1, width: 2.9, height: 4.3, type: 'interactive', tooltip: 'Blood stains', action: 'interact' },
          { id: 'hotspot_1751508569646', x: 74.8, y: 23.2, width: 4.3, height: 5.5, type: 'interactive', tooltip: 'Clock', action: 'interact' },
          { id: 'hotspot_1751508586437', x: 80.7, y: 63.5, width: 6.6, height: 9.1, type: 'interactive', tooltip: 'Experimental instruments', action: 'interact' }
        ]
      },
      1: {
        id: '1',
        name: 'Main Laboratory',
        image: '/images/escape-room/Lab2.png',
        hotspots: [
          { id: 'hotspot_1751509196232', x: 2.9, y: 83.1, width: 10.9, height: 15.9, type: 'navigation', tooltip: 'Return to entrance', action: 'navigate', targetScene: '0' },
          { id: 'hotspot_1751509210962', x: 11, y: 30.4, width: 6.4, height: 7.4, type: 'clue', tooltip: 'Poster', action: 'clue' },
          { id: 'hotspot_1751509222410', x: 16.7, y: 71.7, width: 6.6, height: 4.5, type: 'clue', tooltip: 'Book', action: 'clue' },
          { id: 'hotspot_1751509232871', x: 36.7, y: 47.6, width: 4.4, height: 6.5, type: 'escape', tooltip: 'Escape', action: 'escape' },
          { id: 'hotspot_1751509285379', x: 62.7, y: 55.4, width: 6.1, height: 8.2, type: 'interactive', tooltip: 'Computer', action: 'interact' },
          { id: 'hotspot_1751509306662', x: 81.5, y: 33.6, width: 5.6, height: 7.3, type: 'puzzle', tooltip: 'Password Lock', action: 'puzzle' },
          { id: 'hotspot_1751509321202', x: 86.8, y: 81.7, width: 5.8, height: 7.6, type: 'puzzle', tooltip: 'Confidential documents', action: 'puzzle' }
        ]
      }
    };
  };

  const gameScenes = useMemo(() => getGameScenes(), [session?.gameData]);

  // Initialize progress when game scenes are loaded
  useEffect(() => {
    updateGameProgress(solvedPuzzles);
  }, [gameScenes]); // Re-run when game scenes change

  // Show leave confirmation dialog
  const handleLeaveClick = () => {
    setShowLeaveDialog(true);
  };

  // Confirm leave action - closes the game window
  const handleConfirmLeave = () => {
    window.close();
  };

  // Cancel leave action - hide dialog
  const handleCancelLeave = () => {
    setShowLeaveDialog(false);
  };

  // Handle hotspot interactions
  const handleHotspotClick = (hotspot, event) => {
    
    // Set click position from event
    const clickX = event?.clientX || 400;
    const clickY = event?.clientY || 300;
    setClickPosition({ x: clickX, y: clickY });
  
    // Add visual feedback
    const effectId = `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    setActiveEffects(prev => [...prev, {
      id: effectId,
      type: 'ripple',
      position: clickPosition,
      color: getHotspotColor(hotspot.type)
    }]);
  
    // Remove effect after animation
    setTimeout(() => {
      setActiveEffects(prev => prev.filter(effect => effect.id !== effectId));
    }, 1000);
  
    // Use hotspot.action to determine which modal to show
    switch (hotspot.action) {
      case 'navigate':
      // Use targetScene for preview data, target for sample data  
      handleNavigation(hotspot.targetScene);
        break;
      case 'puzzle':
        handlePuzzle(hotspot);
        break;
      case 'clue':
        handleClue(hotspot);
        break;
      case 'interact':
        handleInteraction(hotspot);
        break;
      case 'escape':
        handleEscape(hotspot);
        break;
      default:
      // If no specific action but it's an interactive hotspot, show interaction  
      if (hotspot.type === 'interactive') {
          handleInteraction(hotspot);
        }
        break;
    }
  };
  
  // Get color for hotspot type
  const getHotspotColor = (type) => {
    const colors = {
      navigation: '#8b5cf6',
      puzzle: '#10b981',
      clue: '#f59e0b',
      interactive: '#667eea'
    };
    return colors[type] || '#667eea';
  };

  // Handle scene navigation
  const handleNavigation = (targetScene) => {
    
    let sceneId;
    if (session?.isPreview && !session?.isDashboardPreview) {
      // For preview mode, targetScene should already be 0-based index
      sceneId = Number(targetScene);
    } else {
      sceneId = targetScene;
    }
  
    if (gameScenes[sceneId]) {
      setIsTransitioning(true);
      setIsLoading(true);
      setTimeout(() => {
        setCurrentScene(sceneId);
        setIsLoading(false);
        setIsTransitioning(false);
      }, 1000);
    } else {
      console.error('❌ Scene not found:', sceneId, 'Available scenes:', Object.keys(gameScenes));
    }
  };
    
  // Handle puzzle interactions
  const handlePuzzle = async (hotspot) => {

    if (solvedPuzzles.includes(hotspot.id)) {
      addFloatingText('✨Solved✨');
      return;
    }

    try {
      let puzzleData = null;

      // Check if hotspot has embedded puzzle data (from game editor)
      if (hotspot.puzzles && hotspot.puzzles.length > 0) {
        // Use the first puzzle from the hotspot
        const puzzle = hotspot.puzzles[0];
        
        // Convert backend type to frontend type format
        let frontendType = puzzle.type;
        if (puzzle.type === 'text') frontendType = 'text input';
        else if (puzzle.type === 'multiple_choice') frontendType = 'multiple choice';
        else if (puzzle.type === 'true_false') frontendType = 'true or false';
        // Fix options format for embedded puzzles too
        let fixedOptions = puzzle.options;
        if (puzzle.options && Array.isArray(puzzle.options)) {
          // Check if options need conversion from {text, id} to {text, value}
          if (puzzle.options.length > 0 && puzzle.options[0].id && !puzzle.options[0].value) {
            fixedOptions = puzzle.options.map(opt => ({
              text: opt.text,
              value: opt.text // Use text as value for consistency
            }));
          } else if (puzzle.options.length > 0 && typeof puzzle.options[0] === 'string') {
            // Handle string array format
            fixedOptions = puzzle.options.map(opt => ({
              text: opt,
              value: opt
            }));
          }
        }

        puzzleData = {
          ...puzzle,
          type: frontendType,
          image: puzzle.image_path || puzzle.image_url || puzzle.image,
          options: fixedOptions
        };
      } else {
        // Try to fetch from API (for games created through backend)
        try {
          const hotspotNumericId = parseInt(hotspot.id.replace("hotspot_", ""));
          puzzleData = await api.getPuzzleByHotspot(hotspotNumericId);
          // Convert backend type to frontend type format
          let frontendType = puzzleData.type;
          if (puzzleData.type === 'text') frontendType = 'text input';
          else if (puzzleData.type === 'multiple_choice') frontendType = 'multiple choice';
          else if (puzzleData.type === 'true_false') frontendType = 'true or false';
          // Fix options format - API returns {text, id} but Modal expects {text, value}
          let fixedOptions = puzzleData.options;
          if (puzzleData.options && Array.isArray(puzzleData.options)) {
            fixedOptions = puzzleData.options.map(opt => ({
              text: opt.text,
              value: opt.text // Use text as value for consistency
            }));
          }

          puzzleData = {
            ...puzzleData,
            type: frontendType,
            image: puzzleData.image_path || puzzleData.image_url || puzzleData.image,
            options: fixedOptions
          };
        } catch (apiError) {
          console.error('Failed to fetch puzzle from API:', apiError);
          addFloatingText("No puzzle found");
          return;
        }
      }

      if (!puzzleData) {
        console.error('No puzzle data available');
        addFloatingText("No puzzle available");
        return;
      }

      const attempts = attemptCount[hotspot.id] || 0;

      setCurrentPuzzle({
        ...puzzleData,
        hotspotId: hotspot.id,
        hotspot: hotspot,
        attemptCount: attempts
      });

      // Handle different puzzle types and their naming conventions
      const puzzleType = puzzleData.type;

      if (puzzleType === 'true_false' || puzzleType === 'true or false') {
        setShowTOFModal(true);
      } else if (puzzleType === 'multiple_choice' || puzzleType === 'multiple choice') {
        setShowMCModal(true);
      } else if (puzzleType === 'text' || puzzleType === 'text input') {
        setShowTIModal(true);
      } else {
        console.warn('Unknown puzzle type:', puzzleType);
        addFloatingText("Unknown puzzle type");
      }
    } catch (error) {
      console.error('Puzzle error:', error);
      addFloatingText("Failed to load puzzle");
    }
  };

  // Update game progress dynamically based on puzzle completion
  const updateGameProgress = (currentSolvedPuzzles) => {
    // Get escape hotspot from current game scenes to determine required puzzles
    const scenes = Object.values(gameScenes);
    let totalRequiredPuzzles = 4; // default fallback

    // Find escape hotspot to get required puzzle count
    for (const scene of scenes) {
      const escapeHotspot = scene.hotspots?.find(h => h.type === 'escape');
      if (escapeHotspot && escapeHotspot.required_puzzles) {
        totalRequiredPuzzles = escapeHotspot.required_puzzles;
        break;
      }
    }

    // Calculate progress based on puzzles solved vs required
    const progress = Math.min(100, Math.round((currentSolvedPuzzles.length / totalRequiredPuzzles) * 100));
    setGameProgress(progress);
  };

  const handlePuzzleSubmit = (result) => {
    const puzzleId = result.puzzle.hotspotId;

    // Always count the attempt (whether correct or incorrect)
    setAttemptCount(prev => {
      const newCount = {
        ...prev,
        [puzzleId]: (prev[puzzleId] || 0) + 1
      };
      console.log('🎮 [DEBUG] Attempt count updated:', newCount);
      return newCount;
    });

    if (result.isCorrect) {
      // correct answer
      if (!solvedPuzzles.includes(result.puzzle.hotspotId)) {
        const newSolvedPuzzles = [...solvedPuzzles, result.puzzle.hotspotId];
        setSolvedPuzzles(newSolvedPuzzles);

        // Update progress based on puzzle completion
        updateGameProgress(newSolvedPuzzles);

        checkEscapeCondition();
      }
    }
  };

  // Handle clue discoveries
  const handleClue = (hotspot) => {
    if (hotspot.clues && hotspot.clues.length > 0) {
      const clue = hotspot.clues[0];
      const unlockTimeInSeconds = clue.unlock_time * 60;
      if (elapsedTime < unlockTimeInSeconds) {
        const remaining = unlockTimeInSeconds - elapsedTime;
        const display = remaining >= 60
          ? `${Math.ceil(remaining / 60)} mins`
          : `${remaining} seconds`;
        addFloatingText(`Clue unlocks in ${display}`);
        return;
      }
      setClueContent({
        content: clue.clue_text || clue.content || 'No clue text available',
        image: clue.image_url || clue.image || null
      });
      setShowClueModal(true);
      return;
    }
  
    const clues = session?.gameData?.clues || [];
    try {
      if (!hotspot.clue_id) {
        addFloatingText("No clue linked to this hotspot");
        return;
      }
  
      const clue = clues.find(c => c.id === hotspot.clue_id);
      if (!clue) {
        addFloatingText("Clue not found");
        return;
      }
  
      const unlockTimeInSeconds = clue.unlock_time * 60;
      if (elapsedTime < unlockTimeInSeconds) {
        const remaining = unlockTimeInSeconds - elapsedTime;
        const display = remaining >= 60
          ? `${Math.ceil(remaining / 60)} mins`
          : `${remaining} seconds`;
        addFloatingText(`Clue unlocks in ${display}`);
        return;
      }
  
      setClueContent({
        content: clue.clue_text || 'No clue text available',
        image: clue.image_url || null
      });
      setShowClueModal(true);
    } catch (error) {
      console.error("Failed to load clue:", error);
      addFloatingText("Failed to load clue");
    }
  };
  
  
  // Handle general interactions
  const handleInteraction = async(hotspot) => {
    if (hotspot.interaction) {
      setInteraction({
        title: hotspot.interaction.title,
        content: hotspot.interaction.interaction_text,
        image: hotspot.interaction.image_url
      });
      setShowInteractionModal(true);
    } else {
      addFloatingText("No interaction content");
    }
  };
  
  // Add floating text effect
  const addFloatingText = (text, type) => {
    const effectId = Date.now();
    setActiveEffects(prev => [...prev, {
      id: effectId,
      type: 'floating',
      text,
      textType: type,
      position: { x: clickPosition.x, y: clickPosition.y - 50 }
    }]);

    setTimeout(() => {
      setActiveEffects(prev => prev.filter(effect => effect.id !== effectId));
    }, 2000);
  };

  // Check if all puzzles are solved to enable escape
  const checkEscapeCondition = () => {
    // This function is kept for compatibility but escape conditions 
    // are now checked in handleEscape function based on hotspot configuration
  };

  // Store current escape context
  const [currentEscapeData, setCurrentEscapeData] = useState(null);

  // Handle escape attempt
  const handleEscape = (hotspot) => {
    // Get required puzzles count from hotspot configuration
    const required_puzzles = hotspot.required_puzzles || 4; // Default to all 4 puzzles in the game
    const solvedCount = solvedPuzzles.length;
    const escape_message = hotspot.escape_message || 'Congratulations! You have escaped!';

    if (solvedCount >= required_puzzles) {
      // Store escape data for the modal
      setCurrentEscapeData({
        message: escape_message,
        required_puzzles: required_puzzles,
        solvedCount: solvedCount
      });
      setShowEscapeModal(true);
    } else {
      // Not enough puzzles solved
      const remaining = required_puzzles - solvedCount;
      setModalContent({
        type: 'escape_denied',
        title: '🚪 Exit Locked',
        content: `The exit requires you to solve ${required_puzzles} puzzle${required_puzzles > 1 ? 's' : ''} to unlock.\n\nProgress: ${solvedCount}/${required_puzzles} puzzles solved\n\nYou need to solve ${remaining} more puzzle${remaining > 1 ? 's' : ''} to escape.`,
        hotspot: hotspot
      });
      setShowModal(true);
    }
  };

  // Save game data (shared logic for both View Results and Exit)
  const saveGameDataBeforeResults = async () => {
    // Prevent duplicate saves
    if (gameDataSaved) {
      console.log('🎮 [REAL GAME DATA] Data already saved, skipping...');
      return;
    }
    // Calculate real game data
    const gameEndTime = Date.now();
    const completionTimeSeconds = Math.round((gameEndTime - gameStartTime) / 1000);
    
    // Store the final completion time to prevent it from continuing to count
    setFinalCompletionTime(completionTimeSeconds);
    
    const totalAttempts = Object.values(attemptCount).reduce((sum, count) => sum + count, 0) || 1;
    const puzzlesSolved = solvedPuzzles.length;
    const totalPuzzles = session.gameData.puzzles?.length || 1;
    
    // Success rate = number of puzzles solved (correct attempts) / total attempts * 100
    // Since each solved puzzle represents 1 correct attempt out of all attempts for that puzzle
    const successRate = Math.round((puzzlesSolved / totalAttempts) * 100);
    
    // Debug: Log real game data
    console.log('🎮 [REAL GAME DATA] Game completed!');
    console.log('🎮 [REAL GAME DATA] Game start time:', new Date(gameStartTime).toISOString());
    console.log('🎮 [REAL GAME DATA] Game end time:', new Date(gameEndTime).toISOString());
    console.log('🎮 [REAL GAME DATA] Completion time (seconds):', completionTimeSeconds);
    console.log('🎮 [REAL GAME DATA] Puzzles solved:', puzzlesSolved, '/', totalPuzzles);
    console.log('🎮 [REAL GAME DATA] Success rate:', successRate + '%');
    console.log('🎮 [REAL GAME DATA] Total attempts:', totalAttempts);
    console.log('🎮 [REAL GAME DATA] Solved puzzles list:', solvedPuzzles);
    console.log('🎮 [REAL GAME DATA] Attempt count:', attemptCount);
    
    // Update game progress to backend
    try {
      if (session.isAnonymous && session.sessionId) {
        // Update anonymous session progress
        const progressData = {
          puzzles_solved: puzzlesSolved,
          total_attempts: totalAttempts,
          completion_time_seconds: completionTimeSeconds,
          is_finished: true
        };
        
        console.log('🎮 [REAL GAME DATA] Updating anonymous session with:', progressData);
        const updateResult = await api.updateAnonymousSessionProgress(session.sessionId, progressData);
        console.log('🎮 [REAL GAME DATA] Anonymous session updated successfully:', updateResult);
        setGameDataSaved(true);
      } else {
        // Update authenticated user progress
        console.log('🎮 [DEBUG] Attempting to update authenticated user progress...');
        console.log('🎮 [DEBUG] Session participationId:', session.participationId);
        console.log('🎮 [DEBUG] Session userId:', session.userId);
        
        // Check if user has valid participation record
        if (session.participationId) {
          const progressData = {
            attempts: totalAttempts,
            puzzles_solved: puzzlesSolved,
            is_finished: true,
            completion_time_seconds: completionTimeSeconds
          };
          
          const updateResult = await api.updateRoomProgress(session.gameData.room_id, progressData);
          console.log('🎮 [SUCCESS] Game progress updated successfully', updateResult);
          
          // Refresh user profile to get updated level and score
          if (user) {
            await refreshUserProfile();
            console.log('🎮 [SUCCESS] Refreshed user profile after game completion');
          }
          setGameDataSaved(true);
        } else {
          // No valid participation - try to create one first
          console.log('🎮 [WARNING] No participationId found, attempting to join room first...');
          try {
            if (session.gameData.room_code) {
              const joinResult = await api.joinRoomWithCode(session.gameData.room_code);
              console.log('🎮 [DEBUG] Successfully joined room:', joinResult);
              
              // Now update progress with the new participation
              const progressData = {
                attempts: totalAttempts,
                puzzles_solved: puzzlesSolved,
                is_finished: true,
                completion_time_seconds: completionTimeSeconds
              };
              
              const updateResult = await api.updateRoomProgress(session.gameData.room_id, progressData);
              console.log('🎮 [SUCCESS] Game progress updated after joining room', updateResult);
              
              // Refresh user profile to get updated level and score
              if (user) {
                await refreshUserProfile();
                console.log('🎮 [SUCCESS] Refreshed user profile after game completion');
              }
              setGameDataSaved(true);
            } else {
              console.log('🎮 [ERROR] No room code available to join room');
              throw new Error('Cannot join room: no room code available');
            }
          } catch (joinError) {
            console.error('🎮 [ERROR] Failed to join room or update progress:', joinError);
            // Fallback: save as anonymous session
            console.log('🎮 [FALLBACK] Creating anonymous session as fallback...');
            try {
              const anonymousSession = await api.createAnonymousSession(session.gameData.room_id, {
                student_name: user?.name || 'Unknown Player',
                joined_at: new Date().toISOString()
              });
              
              const progressData = {
                puzzles_solved: puzzlesSolved,
                total_attempts: totalAttempts,
                completion_time_seconds: completionTimeSeconds,
                is_finished: true
              };
              
              const updateResult = await api.updateAnonymousSessionProgress(anonymousSession.session_id, progressData);
              console.log('🎮 [FALLBACK SUCCESS] Game saved as anonymous session:', updateResult);
              setGameDataSaved(true);
            } catch (fallbackError) {
              console.error('🎮 [FALLBACK ERROR] Failed to save as anonymous session:', fallbackError);
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to update game progress:', error);
    }
  };

  // Handle successful escape
  const handleSuccessfulEscape = async () => {
    setShowEscapeModal(false);
    setCurrentEscapeData(null);
    
    // Save game data first
    await saveGameDataBeforeResults();
    
    // Show victory message and close game
    alert('🎉 Congratulations! You have successfully escaped!');
    window.close(); // Close the game window
  };

  // Control handlers
  const toggleAudio = () => {
    setAudioEnabled(!audioEnabled);
  };

  const resetView = () => {
    // Reset any view transformations
    window.location.reload();
  };

  const openSettings = () => {
    // Could open a settings modal in the future
    alert('Settings panel - coming soon!');
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (error) {
      console.warn('Fullscreen not supported:', error);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Timer handlers
  const handleTimeUp = () => {
    setIsGameEnded(true);
    setIsGamePaused(true);

    // Show time up modal
    setModalContent({
      type: 'timeUp',
      title: '⏰ Time\'s Up!',
      content: 'The time limit has been reached. Your game session has ended.\n\nDon\'t worry - you can always try again to improve your escape time!',
      showCloseButton: true
    });
    setShowModal(true);
  };

  const handleTimerWarning = (message, type) => {
    const warning = {
      id: Date.now() + Math.random(),
      message,
      type
    };

    setTimerWarnings(prev => [...prev, warning]);
  };

  const handleWarningClose = (warningId) => {
    setTimerWarnings(prev => prev.filter(w => w.id !== warningId));
  };

  // Get time limit from game data
  useEffect(() => {

    if (session?.gameData?.time_limit) {
      setTimeLimit(session.gameData.time_limit);
    } else if (session?.isDashboardPreview) {
      // For dashboard preview, try to get from pendingGameData
      const pendingData = localStorage.getItem('pendingGameData');
      if (pendingData) {
        const gameData = JSON.parse(pendingData);
        setTimeLimit(gameData.time_limit || 30);
      } else {
        setTimeLimit(30);
      }
    } else {
      // Default to 30 minutes for all game modes
      setTimeLimit(30);
    }
  }, [session]);

  // Get current scene data
  const getCurrentScene = () => gameScenes[currentScene];

  // Update hotspot discovery status
  const updateHotspots = (sceneHotspots) => {
    return sceneHotspots.map(hotspot => ({
      ...hotspot,
      discovered: hotspot.type === 'puzzle'
        ? solvedPuzzles.includes(hotspot.id)  // For puzzles, check if solved
        : discoveredClues.includes(hotspot.id)  // For clues, check if discovered
    }));
  };

  const scene = getCurrentScene();

  // Add defensive check for undefined scene
  if (!scene) {
    return (
      <div className="game-interface loading-state" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
        color: 'white'
      }}>
        <div className="loading-message" style={{
          textAlign: 'center',
          background: 'rgba(255, 255, 255, 0.1)',
          padding: '40px',
          borderRadius: '16px',
          backdropFilter: 'blur(10px)'
        }}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: '24px' }}>Loading Game...</h2>
          <p style={{ margin: '0', opacity: 0.8 }}>Preparing your escape room experience...</p>
        </div>
      </div>
    );
  }

  return (
    <GameViewport
      aspectRatio="16:9"
      enableFullscreen={false}
      enableAudio={false}
      showControls={false}
    >
      <div className="game-interface">
        {/* Header trigger area */}
        <div className="header-trigger-area"></div>

        {/* Game Header UI */}
        <div className="game-header">
          <div className="player-info">
            <h2>{session.studentName}</h2>
            <span className="room-code">Room: {session.roomCode}</span>
          </div>

          <div className="game-status">
            <div className="current-scene">
              <Eye size={16} />
              <span>{scene.name}</span>
            </div>

            <div className="progress-container">
              <div className="progress-label">
                <Lightbulb size={14} />
                <span>Progress: {gameProgress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${gameProgress}%` }}
                />
              </div>
            </div>

            <div className="clues-counter">
              <span>{discoveredClues.length} clues found</span>
            </div>

            <GameTimer
              timeLimitMinutes={timeLimit}
              onTimeUp={handleTimeUp}
              onWarning={handleTimerWarning}
              onTick={(remaining) => setElapsedTime(timeLimit * 60 - remaining)}
              isPaused={isGamePaused}
              className="game-timer"
            />
          </div>

          <div className="game-controls">
            {/* Game Viewport Controls - moved from GameViewport */}
            <button
              className={`control-btn ${audioEnabled ? 'active' : ''}`}
              onClick={toggleAudio}
              title={audioEnabled ? 'Mute Audio' : 'Enable Audio'}
            >
              {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            <button
              className="control-btn"
              onClick={resetView}
              title="Reset View"
            >
              <RotateCcw size={16} />
            </button>

            <button
              className="control-btn"
              onClick={openSettings}
              title="Settings"
            >
              <Settings size={16} />
            </button>

            <button
              className={`control-btn ${isFullscreen ? 'active' : ''}`}
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              <Maximize size={16} />
            </button>

            <HoverGlow glowColor="#e53e3e" intensity="medium">
              <button className="leave-game-btn" onClick={handleLeaveClick}>
                <LogOut size={18} />
                Leave Game
              </button>
            </HoverGlow>
          </div>
        </div>

        {/* Main Game Content */}
        <div className="game-content">
          <LoadingTransition isLoading={isLoading}>
            <HotspotSystem
              imageUrl={scene.image}
              hotspots={updateHotspots(scene.hotspots)}
              onHotspotClick={handleHotspotClick}
              alt={scene.name}
              className="game-scene"
            />
          </LoadingTransition>
        </div>


        {/* Visual Effects Overlay */}
        <div className="effects-overlay">
          {activeEffects.map(effect => (
            <VisualFeedback
              key={effect.id}
              type={effect.type}
              isActive={true}
              position={effect.position}
              config={{
                color: effect.color,
                text: effect.text,
                type: effect.textType
              }}
              onComplete={() => {
                setActiveEffects(prev => prev.filter(e => e.id !== effect.id));
              }}
            />
          ))}
        </div>
      </div>

      {/* Leave confirmation modal dialog */}
      {showLeaveDialog && (
        <div className="dialog-overlay">
          <div className="dialog-content">
            <div className="dialog-header">
              <h3>Leave Game?</h3>
              <button className="dialog-close" onClick={handleCancelLeave}>
                <X size={20} />
              </button>
            </div>
            <div className="dialog-body">
              <p>Are you sure you want to leave the game? This will close the window and you'll need to rejoin using the room code.</p>
            </div>
            <div className="dialog-actions">
              <button className="dialog-btn dialog-btn-cancel" onClick={handleCancelLeave}>
                Stay in Game
              </button>
              <button className="dialog-btn dialog-btn-confirm" onClick={handleConfirmLeave}>
                <LogOut size={16} />
                Leave Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interaction Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className={`modal-title ${modalContent.type}`}>
                {modalContent.title}
              </h3>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-text">{modalContent.content}</p>
            </div>
            <div className="modal-footer">
              <button
                className="modal-btn primary"
                onClick={() => setShowModal(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Escape Success Modal */}
      {showEscapeModal && (
        <div className="modal-overlay escape-modal">
          <div className="modal-content escape-success" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header escape-header">
              <h3 className="modal-title escape">
                🎉 Laboratory Escape Successful!
              </h3>
            </div>
            <div className="modal-body">
              <div className="escape-content">
                <div className="escape-icon">🔓</div>
                <p className="escape-message">
                  {currentEscapeData?.message || 'Congratulations! You have successfully escaped!'}
                </p>
                <div className="escape-stats">
                  <div className="stat-item">
                    <span className="stat-label">Puzzles Solved:</span>
                    <span className="stat-value">
                      {currentEscapeData?.solvedCount || solvedPuzzles.length}/{currentEscapeData?.required_puzzles || solvedPuzzles.length}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Clues Found:</span>
                    <span className="stat-value">{discoveredClues.length}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Progress:</span>
                    <span className="stat-value">{Math.round((solvedPuzzles.length / (currentEscapeData?.required_puzzles || solvedPuzzles.length)) * 100)}%</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="modal-btn secondary"
                onClick={() => {
                  setShowEscapeModal(false);
                  setCurrentEscapeData(null);
                }}
              >
                Stay and Explore
              </button>
              <button
                className="modal-btn results-btn"
                onClick={async () => {
                  // Save game data first, then show results
                  await saveGameDataBeforeResults();
                  setShowPersonalResults(true);
                }}
              >
                📊 View Results
              </button>
              <button
                className="modal-btn primary escape-btn"
                onClick={handleSuccessfulEscape}
              >
                🚪 Exit Laboratory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Development Tools - Disabled */}

      {/* Timer Warnings */}
      {timerWarnings.map(warning => (
        <TimerWarning
          key={warning.id}
          message={warning.message}
          type={warning.type}
          onClose={() => handleWarningClose(warning.id)}
        />
      ))}
      {showMCModal && currentPuzzle && (currentPuzzle.type === 'multiple_choice' || currentPuzzle.type === 'multiple choice') && (
        <MultipleChoiceModal
          show={showMCModal}
          puzzle={currentPuzzle}
          attemptCount={attemptCount[currentPuzzle?.hotspotId] || 0}
          onHide={() => setShowMCModal(false)}
          onSubmit={handlePuzzleSubmit}
        />
      )}
      {showTOFModal && currentPuzzle && (currentPuzzle.type === 'true_false' || currentPuzzle.type === 'true or false') && (
        <TrueOrFalseModal
          show={showTOFModal}
          puzzle={currentPuzzle}
          attemptCount={attemptCount[currentPuzzle.hotspotId] || 0}
          onHide={() => setShowTOFModal(false)}
          onSubmit={handlePuzzleSubmit}
        />
      )}
      {showTIModal && currentPuzzle && (currentPuzzle.type === 'text' || currentPuzzle.type === 'text input') && (
        <TextInputModal
          show={showTIModal}
          puzzle={currentPuzzle}
          attemptCount={attemptCount[currentPuzzle.hotspotId] || 0}
          onHide={() => setShowTIModal(false)}
          onSubmit={handlePuzzleSubmit}
        />
      )}
      <ClueModal
        show={showClueModal}
        onHide={() => setShowClueModal(false)}
        clue={clueContent}
      />
      <InteractionModal
        show={showInteractionModal}
        onHide={() => setShowInteractionModal(false)}
        interaction={interaction}
      />

      {/* Personal Results Modal */}
      {showPersonalResults && (
        <PersonalResults
          gameData={session.gameData}
          playerName={session.playerName}
          userId={session.userId}
          participationId={session.participationId}
          sessionId={session.sessionId}
          isAnonymous={session.isAnonymous}
          // Pass current game session data
          currentGameData={{
            completionTime: finalCompletionTime || Math.floor((Date.now() - gameStartTime) / 1000),
            puzzlesSolved: solvedPuzzles.length,
            totalPuzzles: session?.gameData?.puzzles?.length || 1, // Use puzzle count from game data
            totalAttempts: Object.values(attemptCount).reduce((sum, count) => sum + count, 0),
            successRate: Object.values(attemptCount).reduce((sum, count) => sum + count, 0) > 0 
              ? (solvedPuzzles.length / Object.values(attemptCount).reduce((sum, count) => sum + count, 0)) * 100 
              : 0
          }}
          onClose={() => setShowPersonalResults(false)}
        />
      )}
    </GameViewport>
  );
};

export default GameInterface;