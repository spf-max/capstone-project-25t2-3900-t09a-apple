import React, { useState, useEffect } from 'react';
import { Copy, X, Move, Square, Circle } from 'lucide-react';
import './HotspotHelper.css';

const HotspotHelper = ({ imageUrl, onClose }) => {
  const [hotspots, setHotspots] = useState([]);
  const [currentHotspot, setCurrentHotspot] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [showCode, setShowCode] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });

  // Handle mouse move to show coordinates
  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
    const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);
    setCursorPos({ x, y });
  };

  // Start drawing a hotspot
  const handleMouseDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 100);
    const y = ((e.clientY - rect.top) / rect.height * 100);
    
    setIsDrawing(true);
    setStartPos({ x, y });
    setCurrentHotspot({
      id: `hotspot_${Date.now()}`,
      x,
      y,
      width: 0,
      height: 0,
      type: 'interactive',
      tooltip: 'New Hotspot',
      action: 'interact'
    });
  };

  // Update hotspot size while drawing
  const handleMouseMoveDrawing = (e) => {
    handleMouseMove(e); // Update cursor position
    
    if (!isDrawing || !currentHotspot) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const currentX = ((e.clientX - rect.left) / rect.width * 100);
    const currentY = ((e.clientY - rect.top) / rect.height * 100);
    
    const width = Math.abs(currentX - startPos.x);
    const height = Math.abs(currentY - startPos.y);
    const x = Math.min(currentX, startPos.x);
    const y = Math.min(currentY, startPos.y);
    
    setCurrentHotspot({
      ...currentHotspot,
      x,
      y,
      width,
      height
    });
  };

  // Finish drawing
  const handleMouseUp = () => {
    if (isDrawing && currentHotspot && currentHotspot.width > 1 && currentHotspot.height > 1) {
      setHotspots([...hotspots, currentHotspot]);
    }
    setIsDrawing(false);
    setCurrentHotspot(null);
  };

  // Delete a hotspot
  const deleteHotspot = (id) => {
    setHotspots(hotspots.filter(h => h.id !== id));
  };

  // Update hotspot properties
  const updateHotspot = (id, field, value) => {
    setHotspots(hotspots.map(h => 
      h.id === id ? { ...h, [field]: value } : h
    ));
  };

  // Copy hotspot code to clipboard
  const copyCode = () => {
    const formattedHotspots = hotspots.map(h => {
      const hotspot = {
        id: h.id,
        x: Math.round(h.x * 10) / 10,
        y: Math.round(h.y * 10) / 10,
        width: Math.round(h.width * 10) / 10,
        height: Math.round(h.height * 10) / 10,
        type: h.type,
        tooltip: h.tooltip,
        action: h.action
      };
      
      // Add target for navigation hotspots
      if (h.type === 'navigation') {
        hotspot.target = h.target || 'room2'; // Default target
      }
      
      return hotspot;
    });
    
    const code = JSON.stringify(formattedHotspots, null, 2);
    navigator.clipboard.writeText(code).then(() => {
      alert('Hotspot code copied to clipboard!');
    }).catch(() => {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = code;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert('Hotspot code copied to clipboard!');
    });
  };

  // Generate hotspot types
  const hotspotTypes = [
    { value: 'navigation', label: 'Navigation', action: 'navigate' },
    { value: 'puzzle', label: 'Puzzle', action: 'puzzle' },
    { value: 'clue', label: 'Clue', action: 'clue' },
    { value: 'interactive', label: 'Interactive', action: 'interact' },
    { value: 'escape', label: 'Escape', action: 'escape' }
  ];
  
  // Update hotspot type and corresponding action
  const updateHotspotType = (id, type) => {
    const typeInfo = hotspotTypes.find(t => t.value === type);
    setHotspots(hotspots.map(h => {
      if (h.id === id) {
        const updatedHotspot = { ...h, type, action: typeInfo?.action || 'interact' };
        // Add default target for navigation hotspots
        if (type === 'navigation') {
          updatedHotspot.target = h.target || 'room2';
        }
        return updatedHotspot;
      }
      return h;
    }));
  };

  return (
    <div className="hotspot-helper-overlay">
      <div className="hotspot-helper-container">
        {/* Header */}
        <div className="helper-header">
          <h2>Hotspot Helper Tool</h2>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>

        {/* Instructions */}
        <div className="helper-instructions">
          <p>Click and drag on the image to create hotspots. Current position: <strong>X: {cursorPos.x}%, Y: {cursorPos.y}%</strong></p>
        </div>

        {/* Main content */}
        <div className="helper-content">
          {/* Image area */}
          <div className="helper-image-container">
            <div 
              className="helper-image-wrapper"
              onMouseMove={handleMouseMoveDrawing}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <img 
                src={imageUrl} 
                alt="Hotspot helper" 
                className="helper-image"
                draggable={false}
              />
              
              {/* Render existing hotspots */}
              {hotspots.map(hotspot => (
                <div
                  key={hotspot.id}
                  className={`helper-hotspot ${hotspot.type}`}
                  style={{
                    left: `${hotspot.x}%`,
                    top: `${hotspot.y}%`,
                    width: `${hotspot.width}%`,
                    height: `${hotspot.height}%`
                  }}
                >
                  <div className="hotspot-label">{hotspot.tooltip}</div>
                </div>
              ))}
              
              {/* Current drawing hotspot */}
              {isDrawing && currentHotspot && (
                <div
                  className="helper-hotspot drawing"
                  style={{
                    left: `${currentHotspot.x}%`,
                    top: `${currentHotspot.y}%`,
                    width: `${currentHotspot.width}%`,
                    height: `${currentHotspot.height}%`
                  }}
                />
              )}
            </div>
          </div>

          {/* Hotspot list */}
          <div className="helper-sidebar">
            <h3>Hotspots ({hotspots.length})</h3>
            
            {hotspots.length === 0 ? (
              <p className="no-hotspots">No hotspots yet. Click and drag on the image to create one.</p>
            ) : (
              <div className="hotspot-list">
                {hotspots.map(hotspot => (
                  <div key={hotspot.id} className="hotspot-item">
                    <div className="hotspot-coords">
                      <span>X: {hotspot.x.toFixed(1)}%</span>
                      <span>Y: {hotspot.y.toFixed(1)}%</span>
                      <span>W: {hotspot.width.toFixed(1)}%</span>
                      <span>H: {hotspot.height.toFixed(1)}%</span>
                    </div>
                    
                    <input
                      type="text"
                      value={hotspot.tooltip}
                      onChange={(e) => updateHotspot(hotspot.id, 'tooltip', e.target.value)}
                      placeholder="Tooltip text"
                      className="hotspot-input"
                    />
                    
                    <select
                      value={hotspot.type}
                      onChange={(e) => updateHotspotType(hotspot.id, e.target.value)}
                      className="hotspot-select"
                    >
                      {hotspotTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    
                    {hotspot.type === 'navigation' && (
                      <input
                        type="text"
                        value={hotspot.target || ''}
                        onChange={(e) => updateHotspot(hotspot.id, 'target', e.target.value)}
                        placeholder="Target scene (e.g., room2)"
                        className="hotspot-input"
                        style={{ marginTop: '4px' }}
                      />
                    )}
                    
                    <button
                      onClick={() => deleteHotspot(hotspot.id)}
                      className="delete-hotspot-btn"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="helper-actions">
              <button onClick={() => setShowCode(!showCode)} className="action-btn">
                {showCode ? 'Hide' : 'Show'} Code
              </button>
              <button onClick={copyCode} className="action-btn primary">
                <Copy size={16} />
                Copy Code
              </button>
            </div>

            {/* Code preview */}
            {showCode && (
              <div className="code-preview">
                <div className="code-header">
                  <span>Generated Hotspot Code ({hotspots.length} hotspots)</span>
                  <button onClick={copyCode} className="copy-code-btn">
                    <Copy size={14} />
                  </button>
                </div>
                <pre>{hotspots.length > 0 ? JSON.stringify(hotspots.map(h => {
                  const hotspot = {
                    id: h.id,
                    x: Math.round(h.x * 10) / 10,
                    y: Math.round(h.y * 10) / 10,
                    width: Math.round(h.width * 10) / 10,
                    height: Math.round(h.height * 10) / 10,
                    type: h.type,
                    tooltip: h.tooltip,
                    action: h.action
                  };
                  if (h.type === 'navigation') {
                    hotspot.target = h.target || 'room2';
                  }
                  return hotspot;
                }), null, 2) : '// No hotspots created yet\n// Click and drag on the image to create hotspots'}</pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotspotHelper;