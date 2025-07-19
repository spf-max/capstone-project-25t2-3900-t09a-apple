import React, { useState, useRef, useEffect } from 'react';
import './HotspotSystem.css';

const HotspotSystem = ({ 
  imageUrl, 
  hotspots = [], 
  onHotspotClick,
  className = "",
  alt = "Game scene"
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [hoveredHotspot, setHoveredHotspot] = useState(null);
  const [clickedHotspot, setClickedHotspot] = useState(null);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  // Handle image load
  const handleImageLoad = () => {
    console.log('✅ Image loaded successfully:', imageUrl);
    setImageLoaded(true);
    if (imageRef.current) {
      setImageDimensions({
        width: imageRef.current.offsetWidth,
        height: imageRef.current.offsetHeight
      });
    }
  };

  // Reset state when imageUrl changes - but only if it's a different URL
  useEffect(() => {
    if (imageRef.current && imageRef.current.src !== imageUrl) {
      setImageLoaded(false);
    }
  }, [imageUrl]);

  // Update dimensions on window resize
  useEffect(() => {
    const handleResize = () => {
      if (imageRef.current) {
        setImageDimensions({
          width: imageRef.current.offsetWidth,
          height: imageRef.current.offsetHeight
        });
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle hotspot click with visual feedback
  const handleHotspotClick = (hotspot, event) => {
    event.preventDefault();
    event.stopPropagation();
    
    // Visual feedback
    setClickedHotspot(hotspot.id);
    setTimeout(() => setClickedHotspot(null), 300);
    
    // Trigger callback
    if (onHotspotClick) {
      onHotspotClick(hotspot, event);
    }
  };

  // Calculate hotspot position based on percentage coordinates
  const getHotspotStyle = (hotspot) => {
    return {
      left: `${hotspot.x}%`,
      top: `${hotspot.y}%`,
      width: `${hotspot.width || 3}%`,
      height: `${hotspot.height || 3}%`,
    };
  };

  return (
    <div 
      ref={containerRef}
      className={`hotspot-container ${className} ${imageLoaded ? 'loaded' : 'loading'}`}
    >
      {/* Main game image */}
      <img
        ref={imageRef}
        src={imageUrl}
        alt={alt}
        className="hotspot-image"
        onLoad={handleImageLoad}
        onError={(e) => {
          console.error('🚨 Image failed to load:', imageUrl, e);
          if (imageUrl.startsWith('blob:')) {
            console.error('🚨 Blob URL might be expired or invalid');
          }
          setImageLoaded(true); // Still show the container even if image fails
        }}
        draggable={false}
        key={imageUrl} // Force remount when URL changes
      />
      
      {/* Loading overlay */}
      {!imageLoaded && (
        <div className="hotspot-loading">
          <div className="loading-spinner"></div>
          <p>Loading scene...</p>
        </div>
      )}
      
      {/* Hotspot overlays */}
      {imageLoaded && hotspots.map((hotspot) => (
        <div
          key={hotspot.id}
          className={`hotspot ${hotspot.type || 'interactive'} ${
            hoveredHotspot === hotspot.id ? 'hovered' : ''
          } ${
            clickedHotspot === hotspot.id ? 'clicked' : ''
          } ${
            hotspot.discovered ? 'discovered' : ''
          }`}
          style={getHotspotStyle(hotspot)}
          onClick={(e) => handleHotspotClick(hotspot, e)}
          onMouseEnter={() => setHoveredHotspot(hotspot.id)}
          onMouseLeave={() => setHoveredHotspot(null)}
          title={hotspot.tooltip || hotspot.name}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              handleHotspotClick(hotspot, e);
            }
          }}
        >
          {/* Hotspot visual indicator */}
          <div className="hotspot-indicator">
            <div className="hotspot-pulse"></div>
            <div className="hotspot-dot">
              {hotspot.type === 'navigation' && (
                <div className="navigation-arrow">→</div>
              )}
            </div>
          </div>
          
          {/* Hotspot tooltip */}
          {hoveredHotspot === hotspot.id && hotspot.tooltip && (
            <div className="hotspot-tooltip">
              {hotspot.tooltip}
            </div>
          )}
        </div>
      ))}
      
      {/* Cursor indicator for better UX */}
      <div className="cursor-indicator"></div>
    </div>
  );
};

export default HotspotSystem;