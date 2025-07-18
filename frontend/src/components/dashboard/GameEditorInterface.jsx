import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ArrowLeft, Upload, Save, X, Plus, Trash2, Edit, MousePointer, Eye, Trash, AlertTriangle, Library, BookmarkPlus } from 'lucide-react';
import './GameEditorInterface.css';
import AssetLibraryModal from '../library/AssetLibraryModal';

const GameEditorInterface = ({ gameData, onBack, onComplete }) => {
  const [backgrounds, setBackgrounds] = useState(gameData?.backgrounds || []);
  const [backgroundNames, setBackgroundNames] = useState(gameData?.backgroundNames || {});
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [hotspotsByBg, setHotspotsByBg] = useState(gameData?.hotspotsByBg || {});
  
  // Drawing state for drag-to-create hotspots
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingType, setDrawingType] = useState(null);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentRect, setCurrentRect] = useState(null);
  
  // Selection and editing
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [editingHotspot, setEditingHotspot] = useState(null);
  const [showHotspotModal, setShowHotspotModal] = useState(false);
  
  // Delete confirmation modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Asset library modal
  const [showAssetLibrary, setShowAssetLibrary] = useState(false);
  const [assetLibraryType, setAssetLibraryType] = useState('all');
  
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  const hotspotTypes = [
    { type: 'navigation', label: 'Navigation', color: '#8b5cf6', icon: '→', description: 'Move between scenes' },
    { type: 'puzzle', label: 'Puzzle', color: '#10b981', icon: '🧩', description: 'Add puzzles only' },
    { type: 'clue', label: 'Clue', color: '#f59e0b', icon: '💡', description: 'Add clues only' },
    { type: 'interactive', label: 'Interactive', color: '#667eea', icon: '🔍', description: 'General interactions' },
    { type: 'escape', label: 'Escape', color: '#ffd700', icon: '🚪', description: 'Final exit point' }
  ];

  const getCurrentHotspots = () => hotspotsByBg[currentBgIndex] || [];

  const handleUploadBackground = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const url = URL.createObjectURL(file);
    const newIndex = backgrounds.length;
    const fileName = file.name.replace(/\.[^/.]+$/, ""); // Remove file extension
    
    setBackgrounds(prev => [...prev, url]);
    setBackgroundNames(prev => ({
      ...prev,
      [newIndex]: fileName || `Scene ${newIndex + 1}`
    }));
    setCurrentBgIndex(newIndex);
  };

  const handleDeleteBackground = () => {
    if (backgrounds.length <= 1) {
      alert('Cannot delete the last scene. You need at least one background image.');
      return;
    }
    
    setShowDeleteModal(true);
  };

  const confirmDeleteBackground = () => {

    // Remove the background
    const newBackgrounds = backgrounds.filter((_, index) => index !== currentBgIndex);
    
    // Update background names - shift indices down for backgrounds after deleted one
    const newBackgroundNames = {};
    Object.keys(backgroundNames).forEach(key => {
      const index = parseInt(key);
      if (index < currentBgIndex) {
        // Keep indices before deleted scene
        newBackgroundNames[index] = backgroundNames[index];
      } else if (index > currentBgIndex) {
        // Shift indices down for scenes after deleted one
        newBackgroundNames[index - 1] = backgroundNames[index];
      }
      // Skip the deleted scene (index === currentBgIndex)
    });

    // Update hotspots - shift indices down for scenes after deleted one
    const newHotspotsByBg = {};
    Object.keys(hotspotsByBg).forEach(key => {
      const index = parseInt(key);
      if (index < currentBgIndex) {
        // Keep hotspots for scenes before deleted scene, but update navigation targets
        const updatedHotspots = hotspotsByBg[index].map(hotspot => {
          if (hotspot.type === 'navigation' && hotspot.targetScene) {
            const targetIndex = parseInt(hotspot.targetScene);
            if (targetIndex === currentBgIndex) {
              // Target scene is being deleted - clear the target
              return { ...hotspot, targetScene: '' };
            } else if (targetIndex > currentBgIndex) {
              // Target scene index needs to be shifted down
              return { ...hotspot, targetScene: (targetIndex - 1).toString() };
            }
          }
          return hotspot;
        });
        newHotspotsByBg[index] = updatedHotspots;
      } else if (index > currentBgIndex) {
        // Shift indices down for scenes after deleted one and update navigation targets
        const updatedHotspots = hotspotsByBg[index].map(hotspot => {
          if (hotspot.type === 'navigation' && hotspot.targetScene) {
            const targetIndex = parseInt(hotspot.targetScene);
            if (targetIndex === currentBgIndex) {
              // Target scene is being deleted - clear the target
              return { ...hotspot, targetScene: '' };
            } else if (targetIndex > currentBgIndex) {
              // Target scene index needs to be shifted down
              return { ...hotspot, targetScene: (targetIndex - 1).toString() };
            }
          }
          return hotspot;
        });
        newHotspotsByBg[index - 1] = updatedHotspots;
      }
      // Skip hotspots for deleted scene (index === currentBgIndex)
    });

    setBackgrounds(newBackgrounds);
    setBackgroundNames(newBackgroundNames);
    setHotspotsByBg(newHotspotsByBg);
    
    // Adjust current scene index
    if (currentBgIndex >= newBackgrounds.length) {
      setCurrentBgIndex(newBackgrounds.length - 1);
    }
    
    // Clear selected hotspot
    setSelectedHotspot(null);
    setShowDeleteModal(false);
  };

  const getRelativePosition = (e) => {
    if (!imageRef.current) return { x: 0, y: 0 };
    
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
  };

  const handleMouseDown = (e) => {
    if (!drawingType || !imageRef.current) return;
    
    e.preventDefault();
    const pos = getRelativePosition(e);
    setStartPos(pos);
    setIsDrawing(true);
    setCurrentRect({ ...pos, width: 0, height: 0 });
  };

  const handleMouseMove = (e) => {
    if (!isDrawing || !drawingType) return;
    
    const pos = getRelativePosition(e);
    const width = Math.abs(pos.x - startPos.x);
    const height = Math.abs(pos.y - startPos.y);
    const x = Math.min(startPos.x, pos.x);
    const y = Math.min(startPos.y, pos.y);
    
    setCurrentRect({ x, y, width, height });
  };

  const handleMouseUp = (e) => {
    if (!isDrawing || !drawingType || !currentRect) return;
    
    // Only create hotspot if it has meaningful size
    if (currentRect.width > 1 && currentRect.height > 1) {
      // Check if trying to create escape hotspot when one already exists
      if (drawingType === 'escape') {
        const currentHotspots = hotspotsByBg[currentBgIndex] || [];
        const existingEscape = currentHotspots.find(h => h.type === 'escape');
        if (existingEscape) {
          alert('Only one escape hotspot is allowed per scene. Please delete the existing escape hotspot first.');
          setIsDrawing(false);
          setCurrentRect(null);
          setDrawingType(null);
          return;
        }
      }

      const newHotspot = {
        id: `hotspot_${Date.now()}`,
        x: currentRect.x,
        y: currentRect.y,
        width: currentRect.width,
        height: currentRect.height,
        type: drawingType,
        tooltip: `${drawingType} hotspot`,
        puzzles: [],
        clues: [],
        action: drawingType === 'navigation' ? 'navigate' : 
                drawingType === 'puzzle' ? 'puzzle' :
                drawingType === 'clue' ? 'clue' :
                drawingType === 'escape' ? 'escape' :
                drawingType === 'interactive' ? 'interact' : drawingType
      };

      // Add type-specific default values
      if (drawingType === 'navigation') {
        newHotspot.targetScene = '';
      } else if (drawingType === 'escape') {
        newHotspot.requiredPuzzles = 0;
        newHotspot.escapeMessage = 'Congratulations! You have escaped!';
      }
      
      setHotspotsByBg(prev => ({
        ...prev,
        [currentBgIndex]: [...(prev[currentBgIndex] || []), newHotspot]
      }));
      
      setSelectedHotspot(newHotspot.id);
    }
    
    setIsDrawing(false);
    setCurrentRect(null);
    setDrawingType(null);
  };

  // Handle assets from library
  const handleAssetsFromLibrary = (assets) => {
    assets.forEach(asset => {
      if (asset.type === 'background' && asset.src) {
        const newIndex = backgrounds.length;
        setBackgrounds(prev => [...prev, asset.src]);
        setBackgroundNames(prev => ({
          ...prev,
          [newIndex]: asset.name || `Scene ${newIndex + 1}`
        }));
        setCurrentBgIndex(newIndex);
      }
    });
  };

  // Handle saving assets to personal library
  const handleSaveToLibrary = (type, assetData) => {
    try {
      // Get existing personal library from localStorage
      const existingLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
      
      // Create new asset with unique ID and metadata
      const newAsset = {
        ...assetData,
        id: `personal_${type}_${Date.now()}`,
        createdAt: new Date().toISOString(),
        usedCount: 0
      };
      
      // Check if asset already exists (by name and type)
      const existingAsset = existingLibrary.find(asset => 
        asset.name === newAsset.name && asset.type === newAsset.type
      );
      
      if (existingAsset) {
        alert(`"${assetData.name}" is already in your personal library!`);
        return;
      }
      
      // Add new asset to library
      const updatedLibrary = [...existingLibrary, newAsset];
      
      // Save to localStorage
      localStorage.setItem('personalLibrary', JSON.stringify(updatedLibrary));
      
      // Trigger custom event to notify other components
      window.dispatchEvent(new CustomEvent('personalLibraryUpdated'));
      
      console.log('Saved to library:', newAsset);
      alert(`"${assetData.name}" has been saved to your personal library!`);
      
      // In a real implementation, you would make an API call here:
      // await apiClient.post('/user/library/assets', newAsset);
      
    } catch (error) {
      console.error('Error saving to library:', error);
      alert('Failed to save to library. Please try again.');
    }
  };

  const handleHotspotClick = (hotspot, e) => {
    e.stopPropagation();
    setSelectedHotspot(hotspot.id);
  };

  const handleHotspotDoubleClick = (hotspot, e) => {
    e.stopPropagation();
    if (hotspot.type === 'puzzle' || hotspot.type === 'clue' || hotspot.type === 'interactive' || 
        hotspot.type === 'navigation' || hotspot.type === 'escape') {
      setEditingHotspot(hotspot);
      setShowHotspotModal(true);
    }
  };

  const deleteSelectedHotspot = useCallback(() => {
    if (!selectedHotspot) return;
    
    setHotspotsByBg(prev => ({
      ...prev,
      [currentBgIndex]: prev[currentBgIndex]?.filter(h => h.id !== selectedHotspot) || []
    }));
    setSelectedHotspot(null);
  }, [selectedHotspot, currentBgIndex]);

  const saveHotspotConfig = (updatedHotspot) => {
    setHotspotsByBg(prev => ({
      ...prev,
      [currentBgIndex]: prev[currentBgIndex]?.map(h => 
        h.id === updatedHotspot.id ? updatedHotspot : h
      ) || []
    }));
    setShowHotspotModal(false);
    setEditingHotspot(null);
  };

  const handleComplete = () => {
    const completeData = {
      ...gameData,
      backgrounds,
      backgroundNames,
      hotspotsByBg
    };
    onComplete(completeData);
  };

  const handlePreview = () => {
    // Create preview data
    const previewData = {
      ...gameData,
      backgrounds,
      backgroundNames,
      hotspotsByBg,
      isPreview: true
    };
    
    // Store preview data in localStorage
    localStorage.setItem('previewGameData', JSON.stringify(previewData));
    
    // Open preview in new window
    const previewUrl = `/game?preview=true&name=Preview%20Player`;
    window.open(previewUrl, '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' && selectedHotspot) {
        deleteSelectedHotspot();
      }
      if (e.key === 'Escape') {
        setDrawingType(null);
        setSelectedHotspot(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedHotspot, deleteSelectedHotspot]);

  const prevScene = () => setCurrentBgIndex(i => Math.max(0, i - 1));
  const nextScene = () => setCurrentBgIndex(i => Math.min(backgrounds.length - 1, i + 1));

  return (
    <div className="game-editor-interface">
      {/* Header */}
      <div className="editor-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={20} />
          Back
        </button>
        <div className="header-title">
          <h1>{gameData?.isEdit ? 'Edit Game Scenes & Hotspots' : 'Configure Game Scenes & Hotspots'}</h1>
          <p>{gameData?.title}</p>
        </div>
        <div className="header-actions">
          <button className="preview-btn" onClick={handlePreview}>
            <Eye size={20} />
            Preview
          </button>
          <button className="save-btn" onClick={handleComplete}>
            <Save size={20} />
            {gameData?.isEdit ? 'Save Changes' : 'Save & Create Game'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="editor-content">
        {/* Sidebar */}
        <div className="editor-sidebar">
          {/* Instructions - moved to top */}
          <div className="sidebar-section instructions-section">
            <h3>💡 Quick Instructions</h3>
            <ul className="instructions">
              <li>📷 Upload background images for scenes</li>
              <li>🖱️ Select a tool and drag to create hotspots</li>
              <li>👆 Click hotspots to select them</li>
              <li>✏️ Double-click or use edit button to configure</li>
              <li>⌫ Press Delete to remove selected hotspot</li>
            </ul>
          </div>

          {/* Scene Navigation */}
          <div className="sidebar-section">
            <h3>Scenes</h3>
            <div className="scene-nav">
              <button onClick={prevScene} disabled={currentBgIndex === 0}>
                ←
              </button>
              <span>
                {backgrounds.length ? `${currentBgIndex + 1}/${backgrounds.length}` : '0/0'}
              </span>
              <button onClick={nextScene} disabled={currentBgIndex === backgrounds.length - 1}>
                →
              </button>
              {backgrounds.length > 0 && (
                <>
                  <button 
                    onClick={() => handleSaveToLibrary('background', {
                      name: backgroundNames[currentBgIndex] || `Scene ${currentBgIndex + 1}`,
                      src: backgrounds[currentBgIndex],
                      type: 'background',
                      category: gameData?.category || 'general'
                    })}
                    className="save-to-library-btn"
                    title="Save current background to personal library"
                  >
                    <BookmarkPlus size={14} />
                  </button>
                  <button 
                    onClick={handleDeleteBackground}
                    className="delete-scene-btn"
                    title="Delete current scene"
                    disabled={backgrounds.length <= 1}
                  >
                    <Trash size={14} />
                  </button>
                </>
              )}
            </div>
            
            {/* Scene Name Editor */}
            {backgrounds.length > 0 && (
              <div className="scene-name-editor">
                <label>Scene Name:</label>
                <input
                  type="text"
                  value={backgroundNames[currentBgIndex] || ''}
                  onChange={(e) => setBackgroundNames(prev => ({
                    ...prev,
                    [currentBgIndex]: e.target.value
                  }))}
                  placeholder={`Scene ${currentBgIndex + 1}`}
                  className="scene-name-input"
                />
              </div>
            )}
            
            <label className="upload-btn">
              <Upload size={16} />
              Add Background
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleUploadBackground}
                style={{ display: 'none' }}
              />
            </label>
            <button 
              className="library-btn"
              onClick={() => {
                setAssetLibraryType('background');
                setShowAssetLibrary(true);
              }}
            >
              <Library size={16} />
              Browse Background Library
            </button>
          </div>

          {/* Hotspot Tools */}
          <div className="sidebar-section">
            <h3>Hotspot Tools</h3>
            <div className="tool-instruction">
              {drawingType ? (
                <p className="active-tool">
                  <MousePointer size={14} />
                  Click and drag to create {drawingType} hotspot
                </p>
              ) : (
                <p>Select a tool and drag on the image to create hotspots</p>
              )}
            </div>
            <div className="hotspot-tools">
              {hotspotTypes.map(tool => (
                <button
                  key={tool.type}
                  className={`tool-btn ${drawingType === tool.type ? 'active' : ''}`}
                  onClick={() => setDrawingType(drawingType === tool.type ? null : tool.type)}
                  style={{ '--tool-color': tool.color }}
                  title={tool.description}
                >
                  <span className="tool-icon">{tool.icon}</span>
                  <div className="tool-info">
                    <div className="tool-label">{tool.label}</div>
                    <div className="tool-description">{tool.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Hotspot List - expanded */}
          <div className="sidebar-section hotspot-list-section">
            <h3>Hotspots ({getCurrentHotspots().length})</h3>
            {getCurrentHotspots().length === 0 ? (
              <div className="no-hotspots">
                <div className="empty-icon">🎯</div>
                <p>No hotspots on this scene</p>
                <small>Use the tools above to create interactive areas</small>
              </div>
            ) : (
              <div className="hotspot-list">
                {getCurrentHotspots().map(hotspot => (
                  <div 
                    key={hotspot.id}
                    className={`hotspot-item ${selectedHotspot === hotspot.id ? 'selected' : ''}`}
                    onClick={() => setSelectedHotspot(hotspot.id)}
                  >
                    <div className="hotspot-info">
                      <span 
                        className="type-indicator"
                        style={{ backgroundColor: hotspotTypes.find(t => t.type === hotspot.type)?.color }}
                      />
                      <div>
                        <div className="hotspot-label">{hotspot.tooltip}</div>
                        <div className="hotspot-details">
                          {hotspot.type} • {Math.round(hotspot.width)}×{Math.round(hotspot.height)}
                        </div>
                      </div>
                    </div>
                    <div className="hotspot-actions">
                      {(hotspot.type === 'puzzle' || hotspot.type === 'clue' || hotspot.type === 'interactive' ||
                        hotspot.type === 'navigation' || hotspot.type === 'escape') && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingHotspot(hotspot);
                            setShowHotspotModal(true);
                          }}
                          className="action-btn edit"
                          title={`Configure ${hotspot.type}`}
                        >
                          <Edit size={14} />
                        </button>
                      )}
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedHotspot(hotspot.id);
                          deleteSelectedHotspot();
                        }}
                        className="action-btn delete"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Image Editor */}
        <div className="image-editor" ref={containerRef}>
          {backgrounds[currentBgIndex] ? (
            <div 
              className="image-container"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{ cursor: drawingType ? 'crosshair' : 'default' }}
            >
              <img
                ref={imageRef}
                src={backgrounds[currentBgIndex]}
                alt="Game background"
                className="game-image"
                draggable={false}
              />
              
              {/* Existing Hotspots */}
              {getCurrentHotspots().map(hotspot => (
                <div
                  key={hotspot.id}
                  className={`editor-hotspot ${hotspot.type} ${selectedHotspot === hotspot.id ? 'selected' : ''}`}
                  style={{
                    left: `${hotspot.x}%`,
                    top: `${hotspot.y}%`,
                    width: `${hotspot.width}%`,
                    height: `${hotspot.height}%`,
                  }}
                  onClick={(e) => handleHotspotClick(hotspot, e)}
                  onDoubleClick={(e) => handleHotspotDoubleClick(hotspot, e)}
                >
                  <div className="hotspot-content">
                    {hotspotTypes.find(t => t.type === hotspot.type)?.icon}
                  </div>
                  <div className="hotspot-label">{hotspot.tooltip}</div>
                  {(hotspot.puzzles?.length > 0 || hotspot.clues?.length > 0) && (
                    <div className="config-badge">
                      {hotspot.puzzles?.length || 0}P / {hotspot.clues?.length || 0}C
                    </div>
                  )}
                </div>
              ))}
              
              {/* Drawing Preview */}
              {isDrawing && currentRect && (
                <div
                  className={`editor-hotspot ${drawingType} drawing`}
                  style={{
                    left: `${currentRect.x}%`,
                    top: `${currentRect.y}%`,
                    width: `${currentRect.width}%`,
                    height: `${currentRect.height}%`,
                  }}
                >
                  <div className="hotspot-content">
                    {hotspotTypes.find(t => t.type === drawingType)?.icon}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-content">
                <Upload size={48} />
                <h3>No Background Image</h3>
                <p>Upload a background image to start creating hotspots</p>
                <label className="upload-btn primary">
                  <Upload size={16} />
                  Upload Background
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleUploadBackground}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hotspot Configuration Modal */}
      {showHotspotModal && editingHotspot && (
        <HotspotConfigModal
          hotspot={editingHotspot}
          gameData={gameData}
          allHotspots={hotspotsByBg}
          backgrounds={backgrounds}
          backgroundNames={backgroundNames}
          onSave={saveHotspotConfig}
          onClose={() => {
            setShowHotspotModal(false);
            setEditingHotspot(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <DeleteConfirmModal
          sceneName={backgroundNames[currentBgIndex] || `Scene ${currentBgIndex + 1}`}
          hotspotCount={getCurrentHotspots().length}
          onConfirm={confirmDeleteBackground}
          onCancel={() => setShowDeleteModal(false)}
        />
      )}

      {/* Asset Library Modal */}
      <AssetLibraryModal
        isOpen={showAssetLibrary}
        onClose={() => setShowAssetLibrary(false)}
        onConfirm={assetLibraryType === 'background' ? handleAssetsFromLibrary : assetLibraryType === 'all' ? null : handleAssetsFromLibrary}
        assetType={assetLibraryType}
        title={
          assetLibraryType === 'background' ? 'Select Backgrounds from My Library' :
          assetLibraryType === 'all' ? 'Browse My Personal Library' :
          'Select Assets from My Library'
        }
        multiSelect={assetLibraryType !== 'all'}
      />
    </div>
  );
};

// Hotspot Configuration Modal Component
const HotspotConfigModal = ({ hotspot, onSave, onClose, gameData, allHotspots, backgrounds, backgroundNames }) => {
  const [tooltip, setTooltip] = useState(hotspot.tooltip || '');
  const [puzzles, setPuzzles] = useState(hotspot.puzzles || []);
  const [clues, setClues] = useState(hotspot.clues || []);
  const [interactionDescription, setInteractionDescription] = useState(hotspot.interactionDescription || '');
  
  // Navigation-specific settings
  const [targetScene, setTargetScene] = useState(hotspot.targetScene || '');
  
  // Escape-specific settings
  const [requiredPuzzles, setRequiredPuzzles] = useState(hotspot.requiredPuzzles || 0);
  const [escapeMessage, setEscapeMessage] = useState(hotspot.escapeMessage || 'Congratulations! You have escaped!');
  
  // Asset library modal state
  const [showAssetLibrary, setShowAssetLibrary] = useState(false);
  const [assetLibraryType, setAssetLibraryType] = useState('puzzle');
  
  // Determine which tabs should be available based on hotspot type
  const getAvailableTabs = () => {
    const tabs = [{ id: 'basic', label: 'Basic Info' }];
    
    if (hotspot.type === 'navigation') {
      tabs.push({ id: 'navigation', label: 'Navigation Settings' });
    } else if (hotspot.type === 'escape') {
      tabs.push({ id: 'escape', label: 'Escape Conditions' });
    } else if (hotspot.type === 'puzzle') {
      tabs.push({ id: 'puzzles', label: `Puzzles (${puzzles.length})` });
    } else if (hotspot.type === 'clue') {
      tabs.push({ id: 'clues', label: `Clues (${clues.length})` });
    } else if (hotspot.type === 'interactive') {
      // Interactive hotspots contain general interaction content
      tabs.push({ id: 'interaction', label: 'Interaction Content' });
    }
    
    return tabs;
  };
  
  const availableTabs = getAvailableTabs();
  const [activeTab, setActiveTab] = useState(availableTabs[0]?.id || 'basic');

  const addPuzzle = () => {
    setPuzzles([...puzzles, {
      id: `puzzle_${Date.now()}`,
      question: '',
      answer: '',
      type: 'text',
      options: []
    }]);
  };

  const addClue = () => {
    setClues([...clues, {
      id: `clue_${Date.now()}`,
      text: '',
      unlockAfter: 0
    }]);
  };

  const updatePuzzle = (id, field, value) => {
    setPuzzles(puzzles.map(p => 
      p.id === id ? { ...p, [field]: value } : p
    ));
  };

  const updateClue = (id, field, value) => {
    setClues(clues.map(c => 
      c.id === id ? { ...c, [field]: value } : c
    ));
  };

  const removePuzzle = (id) => {
    setPuzzles(puzzles.filter(p => p.id !== id));
  };

  const removeClue = (id) => {
    setClues(clues.filter(c => c.id !== id));
  };

  const getHotspotColor = (type) => {
    const colorMap = {
      'navigation': '#8b5cf6',
      'puzzle': '#10b981',
      'clue': '#f59e0b',
      'interactive': '#667eea',
      'escape': '#ffd700'
    };
    return colorMap[type] || '#9ca3af';
  };

  const getHotspotIcon = (type) => {
    const iconMap = {
      'navigation': '→',
      'puzzle': '🧩',
      'clue': '💡',
      'interactive': '🔍',
      'escape': '🚪'
    };
    return iconMap[type] || '❓';
  };

  const getHotspotDescription = (type) => {
    const descriptions = {
      'navigation': 'Navigation hotspots allow players to move between different scenes in your game.',
      'puzzle': 'Puzzle hotspots present challenges that players must solve to progress.',
      'clue': 'Clue hotspots provide helpful information and hints to guide players.',
      'interactive': 'Interactive hotspots provide general interactions with environmental objects and atmospheric details.',
      'escape': 'Escape hotspots represent the final exit point where players complete the game.'
    };
    return descriptions[type] || 'This hotspot type has special functionality.';
  };

  const getPlaceholderText = (type) => {
    const placeholders = {
      'navigation': 'e.g., "Go to Laboratory"',
      'puzzle': 'e.g., "Password Lock"',
      'clue': 'e.g., "Important Note"',
      'interactive': 'e.g., "Computer Terminal"',
      'escape': 'e.g., "Exit Door"'
    };
    return placeholders[type] || 'Enter display name...';
  };

  const getTotalPuzzlesInGame = () => {
    let total = 0;
    Object.values(allHotspots || {}).forEach(sceneHotspots => {
      sceneHotspots.forEach(h => {
        if (h.puzzles) total += h.puzzles.length;
      });
    });
    // Add current hotspot's puzzles if it's a puzzle/interactive type
    if (hotspot.type === 'puzzle' || hotspot.type === 'interactive') {
      total += puzzles.length;
    }
    return total;
  };

  const handleAssetsFromLibrary = (assets) => {
    if (assetLibraryType === 'puzzle') {
      const newPuzzles = assets.map(asset => ({
        id: `puzzle_${Date.now()}_${Math.random()}`,
        question: asset.question || '',
        answer: asset.answer || '',
        type: 'text',
        options: []
      }));
      setPuzzles([...puzzles, ...newPuzzles]);
    } else if (assetLibraryType === 'clue') {
      const newClues = assets.map(asset => ({
        id: `clue_${Date.now()}_${Math.random()}`,
        text: asset.text || '',
        unlockAfter: 0
      }));
      setClues([...clues, ...newClues]);
    }
    setShowAssetLibrary(false);
  };

  const handleSavePuzzleToLibrary = (puzzle) => {
    const assetData = {
      name: puzzle.question.substring(0, 50) + (puzzle.question.length > 50 ? '...' : ''),
      type: 'puzzle',
      category: gameData?.category || 'general',
      difficulty: 'medium', // You could add difficulty selection
      description: 'Custom puzzle created in game editor',
      question: puzzle.question,
      answer: puzzle.answer,
      puzzleType: puzzle.type,
      options: puzzle.options
    };
    
    try {
      // Get existing personal library from localStorage
      const existingLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
      
      // Create new asset with unique ID and metadata
      const newAsset = {
        ...assetData,
        id: `personal_puzzle_${Date.now()}`,
        createdAt: new Date().toISOString(),
        usedCount: 0
      };
      
      // Check if asset already exists (by name and type)
      const existingAsset = existingLibrary.find(asset => 
        asset.name === newAsset.name && asset.type === newAsset.type
      );
      
      if (existingAsset) {
        alert(`"${assetData.name}" is already in your personal library!`);
        return;
      }
      
      // Add new asset to library
      const updatedLibrary = [...existingLibrary, newAsset];
      
      // Save to localStorage
      localStorage.setItem('personalLibrary', JSON.stringify(updatedLibrary));
      
      // Trigger custom event to notify other components
      window.dispatchEvent(new CustomEvent('personalLibraryUpdated'));
      
      alert(`Puzzle "${assetData.name}" has been saved to your personal library!`);
      
    } catch (error) {
      console.error('Error saving puzzle to library:', error);
      alert('Failed to save puzzle to library. Please try again.');
    }
  };

  const handleSaveClueToLibrary = (clue) => {
    const assetData = {
      name: clue.text.substring(0, 50) + (clue.text.length > 50 ? '...' : ''),
      type: 'clue',
      category: gameData?.category || 'general',
      difficulty: 'easy', // You could add difficulty selection
      description: 'Custom clue created in game editor',
      text: clue.text,
      unlockAfter: clue.unlockAfter
    };
    
    try {
      // Get existing personal library from localStorage
      const existingLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
      
      // Create new asset with unique ID and metadata
      const newAsset = {
        ...assetData,
        id: `personal_clue_${Date.now()}`,
        createdAt: new Date().toISOString(),
        usedCount: 0
      };
      
      // Check if asset already exists (by name and type)
      const existingAsset = existingLibrary.find(asset => 
        asset.name === newAsset.name && asset.type === newAsset.type
      );
      
      if (existingAsset) {
        alert(`"${assetData.name}" is already in your personal library!`);
        return;
      }
      
      // Add new asset to library
      const updatedLibrary = [...existingLibrary, newAsset];
      
      // Save to localStorage
      localStorage.setItem('personalLibrary', JSON.stringify(updatedLibrary));
      
      // Trigger custom event to notify other components
      window.dispatchEvent(new CustomEvent('personalLibraryUpdated'));
      
      alert(`Clue "${assetData.name}" has been saved to your personal library!`);
      
    } catch (error) {
      console.error('Error saving clue to library:', error);
      alert('Failed to save clue to library. Please try again.');
    }
  };

  const handleSave = () => {
    const updatedHotspot = {
      ...hotspot,
      tooltip,
      puzzles,
      clues,
      interactionDescription
    };

    // Add type-specific properties
    if (hotspot.type === 'navigation') {
      updatedHotspot.targetScene = targetScene;
    } else if (hotspot.type === 'escape') {
      updatedHotspot.requiredPuzzles = requiredPuzzles;
      updatedHotspot.escapeMessage = escapeMessage;
    }

    onSave(updatedHotspot);
  };

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Configure {hotspot.type.charAt(0).toUpperCase() + hotspot.type.slice(1)} Hotspot</h2>
            <button onClick={onClose} className="close-btn">
              <X size={20} />
            </button>
          </div>

        <div className="modal-tabs">
          {availableTabs.map(tab => (
            <button 
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="modal-body">
          {activeTab === 'basic' && (
            <div className="tab-content">
              <div className="hotspot-type-info">
                <div className="type-badge" style={{ backgroundColor: getHotspotColor(hotspot.type) }}>
                  {getHotspotIcon(hotspot.type)} {hotspot.type.toUpperCase()}
                </div>
                <p className="type-description">{getHotspotDescription(hotspot.type)}</p>
              </div>
              <div className="form-group">
                <label>Display Name</label>
                <input
                  type="text"
                  value={tooltip}
                  onChange={e => setTooltip(e.target.value)}
                  placeholder={getPlaceholderText(hotspot.type)}
                />
              </div>
            </div>
          )}

          {activeTab === 'navigation' && (
            <div className="tab-content">
              <div className="tab-description">
                <p>Configure which scene this navigation hotspot will take players to.</p>
              </div>
              <div className="form-group">
                <label>Target Scene</label>
                <select
                  value={targetScene}
                  onChange={e => setTargetScene(e.target.value)}
                >
                  <option value="">Select target scene...</option>
                  {backgrounds?.map((bg, index) => (
                    <option key={index} value={index}>
                      {backgroundNames[index] && backgroundNames[index].trim() !== '' 
                        ? backgroundNames[index] 
                        : `Scene ${index + 1}`}
                    </option>
                  ))}
                </select>
                {!targetScene && (
                  <small className="field-hint">
                    Select which scene players will navigate to when they click this hotspot.
                  </small>
                )}
              </div>
            </div>
          )}

          {activeTab === 'escape' && (
            <div className="tab-content">
              <div className="tab-description">
                <p>Set the conditions players must meet to successfully escape the game.</p>
              </div>
              <div className="form-group">
                <label>Required Puzzles to Complete</label>
                <input
                  type="number"
                  value={requiredPuzzles}
                  onChange={e => setRequiredPuzzles(parseInt(e.target.value) || 1)}
                  min="1"
                  max={getTotalPuzzlesInGame()}
                />
                <small className="field-hint">
                  Players must solve at least {requiredPuzzles} puzzle(s) before they can escape.
                  Total puzzles in game: {getTotalPuzzlesInGame()}
                </small>
              </div>
              <div className="form-group">
                <label>Success Message</label>
                <textarea
                  value={escapeMessage}
                  onChange={e => setEscapeMessage(e.target.value)}
                  placeholder="Enter the message players see when they successfully escape..."
                  rows={3}
                />
                <small className="field-hint">
                  This message will be displayed when players successfully complete the game.
                </small>
              </div>
            </div>
          )}

          {activeTab === 'puzzles' && (
            <div className="tab-content">
              <div className="tab-description">
                <p>Create puzzles that players must solve when they interact with this hotspot.</p>
              </div>
              <div className="action-buttons">
                <button onClick={addPuzzle} className="add-btn">
                  <Plus size={16} /> Add Puzzle
                </button>
                <button 
                  onClick={() => {
                    setAssetLibraryType('puzzle');
                    setShowAssetLibrary(true);
                  }}
                  className="library-action-btn"
                >
                  <Library size={16} /> Add from Library
                </button>
              </div>
              {puzzles.map((puzzle, index) => (
                <div key={puzzle.id} className="config-card">
                  <div className="card-header">
                    <h4>Puzzle {index + 1}</h4>
                    <div className="card-actions">
                      <button 
                        onClick={() => handleSavePuzzleToLibrary(puzzle)}
                        className="save-to-library-btn-small"
                        title="Save puzzle to personal library"
                      >
                        <BookmarkPlus size={14} />
                      </button>
                      <button onClick={() => removePuzzle(puzzle.id)} className="delete-btn">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Question</label>
                    <textarea
                      value={puzzle.question}
                      onChange={e => updatePuzzle(puzzle.id, 'question', e.target.value)}
                      placeholder="Enter puzzle question..."
                      rows={3}
                    />
                  </div>
                  <div className="form-group">
                    <label>Type</label>
                    <select
                      value={puzzle.type}
                      onChange={e => updatePuzzle(puzzle.id, 'type', e.target.value)}
                    >
                      <option value="text">Text Answer</option>
                      <option value="multiple">Multiple Choice</option>
                      <option value="number">Number</option>
                    </select>
                  </div>
                  {puzzle.type === 'multiple' ? (
                    <div className="form-group">
                      <label>Options (comma separated)</label>
                      <input
                        value={puzzle.options?.join(', ') || ''}
                        onChange={e => updatePuzzle(puzzle.id, 'options', 
                          e.target.value.split(',').map(o => o.trim()).filter(Boolean)
                        )}
                        placeholder="Option 1, Option 2, Option 3"
                      />
                    </div>
                  ) : (
                    <div className="form-group">
                      <label>Answer</label>
                      <input
                        value={puzzle.answer}
                        onChange={e => updatePuzzle(puzzle.id, 'answer', e.target.value)}
                        placeholder="Enter correct answer..."
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'clues' && (
            <div className="tab-content">
              <div className="tab-description">
                <p>Add helpful clues that will guide players. You can set when each clue becomes available.</p>
              </div>
              <div className="action-buttons">
                <button onClick={addClue} className="add-btn">
                  <Plus size={16} /> Add Clue
                </button>
                <button 
                  onClick={() => {
                    setAssetLibraryType('clue');
                    setShowAssetLibrary(true);
                  }}
                  className="library-action-btn"
                >
                  <Library size={16} /> Add from Library
                </button>
              </div>
              {clues.map((clue, index) => (
                <div key={clue.id} className="config-card">
                  <div className="card-header">
                    <h4>Clue {index + 1}</h4>
                    <div className="card-actions">
                      <button 
                        onClick={() => handleSaveClueToLibrary(clue)}
                        className="save-to-library-btn-small"
                        title="Save clue to personal library"
                      >
                        <BookmarkPlus size={14} />
                      </button>
                      <button onClick={() => removeClue(clue.id)} className="delete-btn">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Clue Text</label>
                    <textarea
                      value={clue.text}
                      onChange={e => updateClue(clue.id, 'text', e.target.value)}
                      placeholder="Enter clue text..."
                      rows={3}
                    />
                  </div>
                  <div className="form-group">
                    <label>Unlock After (minutes)</label>
                    <input
                      type="number"
                      value={clue.unlockAfter}
                      onChange={e => updateClue(clue.id, 'unlockAfter', parseInt(e.target.value) || 0)}
                      min="0"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'interaction' && (
            <div className="tab-content">
              <div className="tab-description">
                <p>Configure the interaction content that will be displayed when players click this hotspot. This should provide atmospheric details, environmental descriptions, or background information.</p>
              </div>
              
              <div className="form-group">
                <label>Interaction Title</label>
                <input
                  type="text"
                  value={tooltip}
                  onChange={e => setTooltip(e.target.value)}
                  placeholder="Enter a descriptive title (e.g., 'Old Laboratory Equipment')..."
                />
              </div>
              
              <div className="form-group">
                <label>Interaction Description</label>
                <textarea
                  value={interactionDescription}
                  onChange={e => setInteractionDescription(e.target.value)}
                  placeholder="Describe what the player observes or experiences when interacting with this object."
                  rows={6}
                />
                <small className="field-hint">
                  This description should focus on setting atmosphere and providing environmental details. Avoid including puzzles (use Puzzle hotspots) or critical clues (use Clue hotspots).
                </small>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={handleSave} className="save-btn">
            Save Configuration
          </button>
          <button onClick={onClose} className="cancel-btn">
            Cancel
          </button>
        </div>
      </div>
    </div>
      
      {/* Asset Library Modal */}
      {showAssetLibrary && (
        <AssetLibraryModal
          isOpen={showAssetLibrary}
          onClose={() => setShowAssetLibrary(false)}
          onConfirm={handleAssetsFromLibrary}
          assetType={assetLibraryType}
          title={assetLibraryType === 'puzzle' ? 'Select Puzzles from My Library' : 'Select Clues from My Library'}
          multiSelect={true}
        />
      )}
    </>
  );
};

// Delete Confirmation Modal Component
const DeleteConfirmModal = ({ sceneName, hotspotCount, onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="delete-modal-content" onClick={e => e.stopPropagation()}>
        <div className="delete-modal-header">
          <div className="delete-modal-icon">
            <AlertTriangle size={48} />
          </div>
          <h2>Delete Scene</h2>
          <button onClick={onCancel} className="close-btn">
            <X size={20} />
          </button>
        </div>

        <div className="delete-modal-body">
          <div className="scene-info">
            <h3>"{sceneName}"</h3>
            <p className="scene-details">
              This scene contains <strong>{hotspotCount} hotspot{hotspotCount !== 1 ? 's' : ''}</strong>
            </p>
          </div>

          <div className="warning-box">
            <AlertTriangle size={20} />
            <div>
              <p><strong>This action cannot be undone!</strong></p>
              <p>Deleting this scene will permanently remove:</p>
              <ul>
                <li>The background image</li>
                <li>All {hotspotCount} hotspot{hotspotCount !== 1 ? 's' : ''} on this scene</li>
                <li>Any navigation links pointing to this scene</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="delete-modal-footer">
          <button onClick={onCancel} className="cancel-btn">
            <X size={16} />
            Cancel
          </button>
          <button onClick={onConfirm} className="delete-confirm-btn">
            <Trash size={16} />
            Delete Scene
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameEditorInterface;