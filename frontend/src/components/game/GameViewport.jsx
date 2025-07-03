import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Maximize, Minimize, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import './GameViewport.css';

const GameViewport = ({ 
  children, 
  aspectRatio = '16:9',
  minWidth = 320,
  maxWidth = 1920,
  enableFullscreen = true,
  enableAudio = true,
  showControls = true,
  onViewportChange
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [orientation, setOrientation] = useState('landscape');
  
  const viewportRef = useRef(null);
  const containerRef = useRef(null);

  // Calculate aspect ratio from string
  const getAspectRatio = useCallback(() => {
    const [width, height] = aspectRatio.split(':').map(Number);
    return width / height;
  }, [aspectRatio]);

  // Calculate optimal viewport size
  const calculateViewportSize = useCallback(() => {
    if (!containerRef.current) return;

    const container = containerRef.current.getBoundingClientRect();
    let availableWidth = container.width;
    let availableHeight = container.height;
    
    // Account for padding and UI elements in non-fullscreen mode
    if (!isFullscreen) {
      availableWidth = Math.max(availableWidth - 20, minWidth); // 10px padding on each side
      availableHeight = Math.max(availableHeight - 50, 200); // Account for collapsed header space + padding
    }
    
    const targetRatio = getAspectRatio();

    let newWidth, newHeight;

    // Calculate size to fit within available space
    if (availableWidth / availableHeight > targetRatio) {
      // Available space is wider than target ratio - height is the limiting factor
      newHeight = availableHeight;
      newWidth = newHeight * targetRatio;
    } else {
      // Available space is taller than target ratio - width is the limiting factor
      newWidth = availableWidth;
      newHeight = newWidth / targetRatio;
    }

    // Apply constraints
    newWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
    newHeight = newWidth / targetRatio;

    // Final check to ensure it fits
    if (newWidth > availableWidth) {
      newWidth = availableWidth;
      newHeight = newWidth / targetRatio;
    }
    if (newHeight > availableHeight) {
      newHeight = availableHeight;
      newWidth = newHeight * targetRatio;
    }

    // Use scale factor to ensure perfect fit
    const scaleX = availableWidth / newWidth;
    const scaleY = availableHeight / newHeight;
    const newScale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down if needed

    setViewportSize({ width: newWidth, height: newHeight });
    setScale(newScale);

    if (onViewportChange) {
      onViewportChange({ 
        width: newWidth, 
        height: newHeight, 
        scale: newScale,
        isFullscreen 
      });
    }
  }, [getAspectRatio, minWidth, maxWidth, isFullscreen, onViewportChange]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      calculateViewportSize();
      
      // Detect orientation change
      const newOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
      setOrientation(newOrientation);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    
    return () => window.removeEventListener('resize', handleResize);
  }, [calculateViewportSize]);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!document.fullscreenElement;
      setIsFullscreen(isCurrentlyFullscreen);
      
      // Recalculate size after fullscreen change
      setTimeout(calculateViewportSize, 100);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [calculateViewportSize]);

  // Toggle fullscreen
  const toggleFullscreen = async () => {
    if (!enableFullscreen) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.warn('Fullscreen not supported:', error);
    }
  };

  // Toggle audio
  const toggleAudio = () => {
    setAudioEnabled(!audioEnabled);
  };

  // Reset viewport
  const resetViewport = () => {
    calculateViewportSize();
  };

  return (
    <div 
      ref={containerRef}
      className={`game-viewport-container ${isFullscreen ? 'fullscreen' : ''} ${orientation}`}
    >
      {/* Viewport Controls */}
      {showControls && (
        <div className="viewport-controls">
          <div className="controls-left">
            <div className="viewport-info">
              <span className="viewport-size">
                {Math.round(viewportSize.width)} × {Math.round(viewportSize.height)}
              </span>
              <span className="viewport-scale">
                {Math.round(scale * 100)}%
              </span>
            </div>
          </div>
          
          <div className="controls-right">
            {enableAudio && (
              <button 
                className={`control-btn ${audioEnabled ? 'active' : ''}`}
                onClick={toggleAudio}
                title={audioEnabled ? 'Mute Audio' : 'Enable Audio'}
              >
                {audioEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            )}
            
            <button 
              className="control-btn"
              onClick={resetViewport}
              title="Reset Viewport"
            >
              <RotateCcw size={18} />
            </button>
            
            <button 
              className="control-btn"
              onClick={() => setShowSettings(!showSettings)}
              title="Viewport Settings"
            >
              <Settings size={18} />
            </button>
            
            {enableFullscreen && (
              <button 
                className={`control-btn ${isFullscreen ? 'active' : ''}`}
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              >
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="viewport-settings">
          <h3>Viewport Settings</h3>
          <div className="setting-group">
            <label>Aspect Ratio: {aspectRatio}</label>
          </div>
          <div className="setting-group">
            <label>Scale: {Math.round(scale * 100)}%</label>
          </div>
          <div className="setting-group">
            <label>Orientation: {orientation}</label>
          </div>
          <button 
            className="settings-close"
            onClick={() => setShowSettings(false)}
          >
            Close
          </button>
        </div>
      )}

      {/* Main Viewport */}
      <div className="game-viewport-wrapper">
        <div 
          ref={viewportRef}
          className="game-viewport"
          style={{
            width: `${viewportSize.width}px`,
            height: `${viewportSize.height}px`,
            transform: `scale(${scale})`,
            '--audio-enabled': audioEnabled ? '1' : '0'
          }}
        >
          {children}
        </div>
      </div>

      {/* Responsive hints for mobile */}
      {orientation === 'portrait' && (
        <div className="orientation-hint">
          <div className="hint-content">
            <div className="hint-icon">📱➡️📱</div>
            <p>For better experience, try rotating your device to landscape mode</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameViewport;