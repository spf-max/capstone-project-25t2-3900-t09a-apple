import { useState, useEffect } from 'react';

// Image Manager - Handles local image loading and error handling
export const ImageManager = {
  // Default placeholder image
  placeholderImage: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI4MDAiIHZpZXdCb3g9IjAgMCAxMjAwIDgwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iODAwIiBmaWxsPSIjMzMzIi8+Cjx0ZXh0IHg9IjYwMCIgeT0iNDAwIiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjQiPkltYWdlIE5vdCBGb3VuZDwvdGV4dD4KPHN2Zz4=',
  
  // Check if image exists
  checkImageExists: (imagePath) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = imagePath;
    });
  },

  // Get image path, return placeholder if not exists
  getImagePath: async (imageName) => {
    const imagePath = `/images/escape-room/${imageName}`;
    const exists = await ImageManager.checkImageExists(imagePath);
    return exists ? imagePath : ImageManager.placeholderImage;
  },

  // Preload all game images
  preloadGameImages: async (scenes) => {
    const imagePromises = Object.values(scenes).map(async (scene) => {
      const imagePath = await ImageManager.getImagePath(scene.imageFile || `${scene.id}.jpg`);
      return { ...scene, image: imagePath };
    });
    
    return Promise.all(imagePromises);
  }
};

// Smart image component - automatically handles loading and errors
export const SmartImage = ({ 
  src, 
  alt, 
  className = "", 
  onLoad = () => {}, 
  onError = () => {},
  fallbackSrc = ImageManager.placeholderImage 
}) => {
  const [imageSrc, setImageSrc] = useState(src);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setImageSrc(src);
    setIsLoading(true);
    setHasError(false);
  }, [src]);

  const handleLoad = () => {
    setIsLoading(false);
    onLoad();
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    setImageSrc(fallbackSrc);
    onError();
  };

  return (
    <div className={`smart-image-container ${className}`}>
      {isLoading && (
        <div className="image-loading">
          <div className="loading-placeholder">
            <div className="loading-spinner"></div>
            <p>Loading image...</p>
          </div>
        </div>
      )}
      <img
        src={imageSrc}
        alt={alt}
        className={`smart-image ${isLoading ? 'loading' : ''} ${hasError ? 'error' : ''}`}
        onLoad={handleLoad}
        onError={handleError}
        style={{ 
          display: isLoading ? 'none' : 'block',
          width: '100%',
          height: '100%',
          objectFit: 'cover'
        }}
      />
      {hasError && (
        <div className="image-error-overlay">
          <p>Image not found: {alt}</p>
          <small>Please add {src} to public/images/escape-room/</small>
        </div>
      )}
    </div>
  );
};

// Game scene configuration - now supports local images
export const createGameScenes = () => ({
  room1: {
    id: 'room1',
    name: 'Mysterious Office',
    imageFile: 'room1.jpg', // Corresponds to public/images/escape-room/room1.jpg
    hotspots: [
      { id: 'door1', x: 50, y: 30, width: 12, height: 25, type: 'navigation', tooltip: 'Enter Secret Room', action: 'navigate', target: 'room2' },
      { id: 'safe1', x: 15, y: 45, width: 8, height: 12, type: 'puzzle', tooltip: 'Mysterious Safe', action: 'puzzle' },
      { id: 'painting1', x: 25, y: 25, width: 10, height: 15, type: 'clue', tooltip: 'Strange Painting', action: 'clue' },
      { id: 'desk1', x: 70, y: 60, width: 15, height: 12, type: 'interactive', tooltip: 'Old Wooden Desk', action: 'interact' }
    ]
  },
  room2: {
    id: 'room2',
    name: 'Hidden Chamber',
    imageFile: 'room2.jpg', // Corresponds to public/images/escape-room/room2.jpg
    hotspots: [
      { id: 'door2', x: 85, y: 35, width: 10, height: 20, type: 'navigation', tooltip: 'Return to Office', action: 'navigate', target: 'room1' },
      { id: 'chest1', x: 30, y: 65, width: 12, height: 10, type: 'puzzle', tooltip: 'Ancient Chest', action: 'puzzle' },
      { id: 'candles1', x: 15, y: 30, width: 8, height: 8, type: 'interactive', tooltip: 'Mysterious Candles', action: 'interact' },
      { id: 'scroll1', x: 60, y: 40, width: 6, height: 8, type: 'clue', tooltip: 'Ancient Scroll', action: 'clue' },
      { id: 'mirror1', x: 75, y: 15, width: 12, height: 15, type: 'puzzle', tooltip: 'Magic Mirror', action: 'puzzle' }
    ]
  },
  // You can easily add more rooms
  room3: {
    id: 'room3',
    name: 'Your Custom Room',
    imageFile: 'custom-room.jpg', // Your custom image
    hotspots: [
      // Custom hotspots
    ]
  }
});

export default ImageManager;