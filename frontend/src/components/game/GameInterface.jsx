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

import clueImage from '../../assets/clue-background/clueBackground2.png'
import api from '../../utils/api';

const GameInterface = ({ session, onLeaveRoom }) => {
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
  const [clueContent, setClueContent] = useState({ content: "" });
  const [elapsedTime, setElapsedTime] = useState(0);
  const [clueUnlockTime, setClueUnlockTime] = useState(120);

  const [interaction, setInteraction] = useState({ title: '', content: '' });
  const [showInteractionModal, setShowInteractionModal] = useState(false);

  // Visual feedback state
  const [activeEffects, setActiveEffects] = useState([]);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });

  // Control states
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Timer states
  const [timeLimit, setTimeLimit] = useState(30); // Default 30 minutes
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
            console.warn('🚨 Legacy blob URL detected, using default:', imageUrl);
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
                } else {
                  console.warn('Target background not found for hotspot:', h.target_room_id, 'Available backgrounds:', scenes.map(s => s.background_id));
                }
              }
              
              // Assign puzzle to interactive hotspots if available
              let puzzleData = [];
              // 新增：根据puzzle_id自动分配puzzle
              if (h.puzzle_id && puzzles.length > 0) {
                const matchedPuzzle = puzzles.find(p => String(p.id) === String(h.puzzle_id));
                if (matchedPuzzle) {
                  let frontendType = matchedPuzzle.type;
                  if (matchedPuzzle.type === 'text') frontendType = 'text input';
                  else if (matchedPuzzle.type === 'multiple_choice') frontendType = 'multiple choice';
                  else if (matchedPuzzle.type === 'true_false') frontendType = 'true or false';
                  puzzleData = [{ ...matchedPuzzle, type: frontendType }];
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
                  type: frontendType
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
                requiredPuzzles: h.required_puzzles,
                escapeMessage: h.escape_message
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
          scenes[index] = {
            id: index.toString(),
            name: backgroundNames?.[index] || `Scene ${index + 1}`,
            image: bgUrl,
            hotspots: hotspotsByBg?.[index] || []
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
    const effectId = Date.now();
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

    // First check if hotspot has puzzle data, regardless of action
    if (hotspot.puzzles && hotspot.puzzles.length > 0) {
      handlePuzzle(hotspot);
      return;
    } else {
      
      // If this hotspot doesn't have a puzzle, but it's marked as a puzzle type,
      // check if there are any available puzzles in the current scene
      if (hotspot.type === 'puzzle') {
        const currentSceneData = getCurrentScene();
        
        const puzzleHotspot = currentSceneData?.hotspots?.find(h => h.puzzles && h.puzzles.length > 0);
        
        if (puzzleHotspot) {
          handlePuzzle(puzzleHotspot);
          return;
        } else {
        }
      }
      
    }

    switch (hotspot.action) {
      case 'navigate':
        // Use targetScene for preview data, target for sample data
        const targetSceneId = hotspot.targetScene || hotspot.target;
        handleNavigation(targetSceneId);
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
      // Game Editor preview mode - use numeric indices
      sceneId = typeof targetScene === 'string' ? parseInt(targetScene) : targetScene;
    } else {
      // Regular game mode or Dashboard preview mode - use original format
      sceneId = targetScene;
    }


    if (gameScenes[sceneId]) {
      setIsTransitioning(true);
      setIsLoading(true);

      // Simulate loading time
      setTimeout(() => {
        setCurrentScene(sceneId);
        setIsLoading(false);
        setIsTransitioning(false);
      }, 1500);
    } else {
      console.error('Scene not found:', sceneId, 'Available scenes:', Object.keys(gameScenes));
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
          image: puzzle.image_path,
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
      if (escapeHotspot && escapeHotspot.requiredPuzzles) {
        totalRequiredPuzzles = escapeHotspot.requiredPuzzles;
        break;
      }
    }
    
    // Calculate progress based on puzzles solved vs required
    const progress = Math.min(100, Math.round((currentSolvedPuzzles.length / totalRequiredPuzzles) * 100));
    setGameProgress(progress);
  };

  const handlePuzzleSubmit = (result) => {
    const puzzleId = result.puzzle.hotspotId;

    if (result.isCorrect) {
      // correct answer
      if (!solvedPuzzles.includes(result.puzzle.hotspotId)) {
        const newSolvedPuzzles = [...solvedPuzzles, result.puzzle.hotspotId];
        setSolvedPuzzles(newSolvedPuzzles);
        
        // Update progress based on puzzle completion
        updateGameProgress(newSolvedPuzzles);

        checkEscapeCondition();
      }
    } else {
      setAttemptCount(prev => ({
        ...prev,
        [puzzleId]: (prev[puzzleId] || 0) + 1
      }));
    }
  };

  // Handle clue discoveries
  const handleClue = (hotspot) => {
    if (elapsedTime < clueUnlockTime) {
      addFloatingText(`Clue unlocks in ${Math.ceil((clueUnlockTime - elapsedTime) / 60)} mins`);
      return;
    }
    // Show clue modal based on hotspot ID
    const clueContent = getClueContent(hotspot.id);
    setClueContent(clueContent);
    setShowClueModal(true);

    // Only add to discoveredClues if this is actually a clue-type hotspot
    if (hotspot.type === 'clue' && !discoveredClues.includes(hotspot.id)) {
      setDiscoveredClues(prev => [...prev, hotspot.id]);
      // Clues give a small bonus to progress (5%) but don't affect main puzzle-based progress
      setGameProgress(prev => Math.min(100, prev + 5));
    }
  };

  // Handle general interactions
  const handleInteraction = (hotspot) => {
    // Show interaction modal based on hotspot ID
    const interactionContent = getInteractionContent(hotspot.id);
    setInteraction({
      title: interactionContent.title,
      content: interactionContent.content,
      image: interactionContent.image
    });
    setShowInteractionModal(true);

    // Small progress bonus for interactions (2%)
    setGameProgress(prev => Math.min(100, prev + 2));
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
    const requiredPuzzles = hotspot.requiredPuzzles || 4; // Default to all 4 puzzles in the game
    const solvedCount = solvedPuzzles.length;
    const escapeMessage = hotspot.escapeMessage || 'Congratulations! You have escaped!';
    
    if (solvedCount >= requiredPuzzles) {
      // Store escape data for the modal
      setCurrentEscapeData({
        message: escapeMessage,
        requiredPuzzles: requiredPuzzles,
        solvedCount: solvedCount
      });
      setShowEscapeModal(true);
    } else {
      // Not enough puzzles solved
      const remaining = requiredPuzzles - solvedCount;
      setModalContent({
        type: 'escape_denied',
        title: '🚪 Exit Locked',
        content: `The exit requires you to solve ${requiredPuzzles} puzzle${requiredPuzzles > 1 ? 's' : ''} to unlock.\n\nProgress: ${solvedCount}/${requiredPuzzles} puzzles solved\n\nYou need to solve ${remaining} more puzzle${remaining > 1 ? 's' : ''} to escape.`,
        hotspot: hotspot
      });
      setShowModal(true);
    }
  };

  // Handle successful escape
  const handleSuccessfulEscape = () => {
    setShowEscapeModal(false);
    setCurrentEscapeData(null);
    // You could redirect to a victory page or show a victory screen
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
    
    if (session?.gameData?.timeLimit) {
      setTimeLimit(session.gameData.timeLimit);
    } else if (session?.isDashboardPreview) {
      // For dashboard preview, try to get from pendingGameData
      const pendingData = localStorage.getItem('pendingGameData');
      if (pendingData) {
        const gameData = JSON.parse(pendingData);
        setTimeLimit(gameData.timeLimit || 30);
      } else {
        setTimeLimit(30);
      }
    } else {
      // Default to 30 minutes for all game modes
      setTimeLimit(30);
    }
  }, [session]);
    
  // Get clue content based on hotspot ID
  const getClueContent = (hotspotId) => {
    const clues = {
      // Lab1 clues
      hotspot_1751508460183: {
        content: 'A tall bookshelf filled with old scientific journals and research papers. As you examine the books, you notice a particular journal is slightly pulled out.\n\nOpening it, you find a handwritten note:\n\n"The old coffer holds secrets from 1953 - the year this laboratory was founded."\n"The modern lock responds to the current time - check the clock for hints."\n\nSome numbers are circled: 1, 9, 5, 3',
        image: clueImage
      },
      // Lab2 clues
      hotspot_1751509210962: {
        content: 'A detailed poster showing the laboratory\'s research timeline and achievements:\n\n"PROJECT GENESIS - TIMELINE"\n1953: Laboratory establishment\n1967: First breakthrough\n1982: Major discovery\n2001: Final protocol\n\nAt the bottom: "Security codes based on milestone years. Advanced lock: 1982, Document safe: 2001"'
      },
      hotspot_1751509222410: {
        content: 'A thick research manual titled "Laboratory Security Protocols". Flipping through the pages, you find important information:\n\n"Emergency procedures require all security systems to be disengaged before escape protocols can be activated."\n\n"Biometric locks respond to milestone year codes."\n"Document safes use reverse chronological sequences."\n\nA bookmark points to: "Escape route activation: ALL LOCKS MUST BE OPENED"'
      }
    };

    return clues[hotspotId] || {
      content: 'There\'s some interesting information here, but careful observation is needed to understand its meaning.'
    };
  };

  // Get interaction content based on hotspot ID
  const getInteractionContent = (hotspotId) => {
    const interactions = {
      // Lab1 interactions
      hotspot_1751508537995: {
        title: '🩸 Blood Stains',
        content: 'Dark red stains on the floor, now dried and old. They seem to tell a story of some past incident in this laboratory.\n\nExamining them closer, you notice they lead toward the coffer area. Whatever happened here might be connected to the secrets hidden in this room.\n\nThe stains appear to be several years old, possibly from the same time period as the laboratory\'s founding.',
        image: clueImage
      },
      hotspot_1751508569646: {
        title: '🕐 Laboratory Clock',
        content: 'An old mechanical clock mounted on the wall. The time shows 12:47.\n\nInterestingly, the clock seems to have stopped at this exact time. There are some scratches around the clock face, and you notice the numbers 1, 2, 4, 7 are slightly more worn than the others.\n\nA small note attached reads: "Time stands still at the moment of discovery."'
      },
      hotspot_1751508586437: {
        title: '⚗️ Experimental Instruments',
        content: 'A collection of vintage scientific instruments including beakers, test tubes, and measuring devices. Most appear to be from the 1950s era.\n\nThe instruments are well-maintained despite their age. Some have residue from old experiments, suggesting they were used for important research.\n\nA small tag reads: "Property of Dr. Watson - Est. 1953"'
      },
      // Lab2 interactions
      hotspot_1751509285379: {
        title: '💻 Main Laboratory Computer',
        content: 'The central computer system for the entire laboratory. Multiple monitors display various systems:\n\nSecurity Status: ACTIVE\nEscape Protocol: LOCKED\nSystems Online: 4/6\n\nA warning message flashes: "All security locks must be disengaged before emergency protocols can be activated."\n\nThe system shows that 2 security locks are still engaged.'
      }
    };

    return interactions[hotspotId] || {
      title: '🔍 Item Inspection',
      content: 'Carefully examined this item and found some interesting details, but more information is needed to fully understand it.'
    };
  };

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
                      {currentEscapeData?.solvedCount || solvedPuzzles.length}/{currentEscapeData?.requiredPuzzles || solvedPuzzles.length}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Clues Found:</span>
                    <span className="stat-value">{discoveredClues.length}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Progress:</span>
                    <span className="stat-value">{Math.round((solvedPuzzles.length / (currentEscapeData?.requiredPuzzles || solvedPuzzles.length)) * 100)}%</span>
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
    </GameViewport>
  );
};

export default GameInterface;