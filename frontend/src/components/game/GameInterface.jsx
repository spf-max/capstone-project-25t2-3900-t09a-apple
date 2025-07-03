import React, { useState, useEffect } from 'react';
import { LogOut, X, Eye, Lightbulb, ArrowLeft, ArrowRight } from 'lucide-react';
import GameViewport from './GameViewport';
import HotspotSystem from './HotspotSystem';
import NavigationTransition, { SceneTransition, LoadingTransition } from './NavigationTransition';
import VisualFeedback, { ParticleEffect, RippleEffect, FloatingText, HoverGlow } from './VisualFeedback';
import './GameInterface.css';

const GameInterface = ({ session, onLeaveRoom }) => {
  // State for controlling the leave confirmation dialog
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  
  // Game state management
  const [currentScene, setCurrentScene] = useState('room1');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inventory, setInventory] = useState([]);
  const [discoveredClues, setDiscoveredClues] = useState([]);
  const [gameProgress, setGameProgress] = useState(0);
  
  // Visual feedback state
  const [activeEffects, setActiveEffects] = useState([]);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  
  // Sample game scenes and hotspots
  const gameScenes = {
    room1: {
      id: 'room1',
      name: 'Laboratory Entrance',
      image: '/images/escape-room/Lab1.png',
      hotspots: [
        { id: 'door1', x: 75, y: 40, width: 15, height: 30, type: 'navigation', tooltip: 'Enter Main Laboratory', action: 'navigate', target: 'room2' },
        { id: 'computer1', x: 20, y: 50, width: 12, height: 15, type: 'interactive', tooltip: 'Laboratory Computer', action: 'interact' },
        { id: 'board1', x: 45, y: 25, width: 20, height: 20, type: 'clue', tooltip: 'Research Board', action: 'clue' },
        { id: 'cabinet1', x: 10, y: 65, width: 10, height: 20, type: 'puzzle', tooltip: 'Locked Cabinet', action: 'puzzle' },
        { id: 'equipment1', x: 85, y: 60, width: 10, height: 15, type: 'interactive', tooltip: 'Lab Equipment', action: 'interact' }
      ]
    },
    room2: {
      id: 'room2',
      name: 'Main Laboratory',
      image: '/images/escape-room/Lab2.png',
      hotspots: [
        { id: 'door2', x: 10, y: 40, width: 15, height: 30, type: 'navigation', tooltip: 'Return to Entrance', action: 'navigate', target: 'room1' },
        { id: 'microscope1', x: 60, y: 55, width: 10, height: 12, type: 'interactive', tooltip: 'Examine Microscope', action: 'interact' },
        { id: 'chemicals1', x: 35, y: 50, width: 15, height: 10, type: 'puzzle', tooltip: 'Chemical Puzzle', action: 'puzzle' },
        { id: 'notebook1', x: 50, y: 65, width: 8, height: 6, type: 'clue', tooltip: 'Research Notebook', action: 'clue' },
        { id: 'safe1', x: 80, y: 35, width: 12, height: 15, type: 'puzzle', tooltip: 'Laboratory Safe', action: 'puzzle' },
        { id: 'poster1', x: 25, y: 20, width: 15, height: 20, type: 'clue', tooltip: 'Scientific Poster', action: 'clue' }
      ]
    }
  };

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
    
    switch (hotspot.action) {
      case 'navigate':
        handleNavigation(hotspot.target);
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
      default:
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
    if (gameScenes[targetScene]) {
      setIsTransitioning(true);
      setIsLoading(true);
      
      // Simulate loading time
      setTimeout(() => {
        setCurrentScene(targetScene);
        setIsLoading(false);
        setIsTransitioning(false);
        
        // Add floating text feedback
        addFloatingText('Moved to ' + gameScenes[targetScene].name, 'info');
      }, 1500);
    }
  };
  
  // Handle puzzle interactions
  const handlePuzzle = (hotspot) => {
    addFloatingText('Puzzle Found!', 'success');
    // Add to discovered clues if not already found
    if (!discoveredClues.includes(hotspot.id)) {
      setDiscoveredClues(prev => [...prev, hotspot.id]);
      setGameProgress(prev => Math.min(100, prev + 20));
    }
  };
  
  // Handle clue discoveries
  const handleClue = (hotspot) => {
    addFloatingText('Clue Discovered!', 'warning');
    if (!discoveredClues.includes(hotspot.id)) {
      setDiscoveredClues(prev => [...prev, hotspot.id]);
      setGameProgress(prev => Math.min(100, prev + 15));
    }
  };
  
  // Handle general interactions
  const handleInteraction = (hotspot) => {
    addFloatingText('Examining...', 'info');
    // Simulate interaction outcome
    setTimeout(() => {
      addFloatingText('Investigation Complete', 'success');
      setGameProgress(prev => Math.min(100, prev + 10));
    }, 1000);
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
  
  // Get current scene data
  const getCurrentScene = () => gameScenes[currentScene];
  
  // Update hotspot discovery status
  const updateHotspots = (sceneHotspots) => {
    return sceneHotspots.map(hotspot => ({
      ...hotspot,
      discovered: discoveredClues.includes(hotspot.id)
    }));
  };

  const scene = getCurrentScene();
  
  return (
    <GameViewport 
      aspectRatio="16:9"
      enableFullscreen={true}
      enableAudio={true}
      showControls={true}
    >
      <div className="game-interface">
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
          </div>
          
          <HoverGlow glowColor="#e53e3e" intensity="medium">
            <button className="leave-game-btn" onClick={handleLeaveClick}>
              <LogOut size={18} />
              Leave Game
            </button>
          </HoverGlow>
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
        
        {/* Navigation Controls */}
        <div className="game-navigation">
          <div className="nav-hint">
            <p>Click on highlighted areas to interact with objects and explore the escape room</p>
          </div>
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
    </GameViewport>
  );
};

export default GameInterface;