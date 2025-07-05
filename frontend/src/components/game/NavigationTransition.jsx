import React, { useState, useEffect } from 'react';
import './NavigationTransition.css';

const NavigationTransition = ({ 
  isTransitioning = false,
  transitionType = 'fade',
  direction = 'forward',
  duration = 800,
  children,
  onTransitionComplete
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [transitionClass, setTransitionClass] = useState('');

  useEffect(() => {
    if (isTransitioning) {
      // Start transition out
      setTransitionClass(`transition-out-${transitionType}-${direction}`);
      
      // After half duration, hide content and start transition in
      const halfDuration = duration / 2;
      
      setTimeout(() => {
        setIsVisible(false);
        setTransitionClass(`transition-in-${transitionType}-${direction}`);
        
        setTimeout(() => {
          setIsVisible(true);
          setTransitionClass('');
          
          // Complete transition
          setTimeout(() => {
            if (onTransitionComplete) {
              onTransitionComplete();
            }
          }, halfDuration);
        }, 50);
      }, halfDuration);
    }
  }, [isTransitioning, transitionType, direction, duration, onTransitionComplete]);

  return (
    <div 
      className={`navigation-transition ${transitionClass}`}
      style={{ 
        '--transition-duration': `${duration / 2}ms`,
        opacity: isVisible ? 1 : 0
      }}
    >
      {children}
    </div>
  );
};

// Transition wrapper for scene changes
export const SceneTransition = ({ 
  currentScene, 
  nextScene, 
  isTransitioning, 
  transitionType = 'slide',
  direction = 'right',
  onComplete
}) => {
  const [displayScene, setDisplayScene] = useState(currentScene);
  const [phase, setPhase] = useState('stable'); // stable, out, in

  useEffect(() => {
    if (isTransitioning && nextScene) {
      setPhase('out');
      
      setTimeout(() => {
        setDisplayScene(nextScene);
        setPhase('in');
        
        setTimeout(() => {
          setPhase('stable');
          if (onComplete) onComplete();
        }, 400);
      }, 400);
    }
  }, [isTransitioning, nextScene, onComplete]);

  return (
    <div className={`scene-transition scene-${phase} transition-${transitionType} direction-${direction}`}>
      {displayScene}
    </div>
  );
};

// Loading transition component
export const LoadingTransition = ({ isLoading, children }) => {
  return (
    <div className={`loading-transition ${isLoading ? 'loading' : 'loaded'}`}>
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-content">
            <div className="loading-spinner-advanced"></div>
            <p>Loading next scene...</p>
          </div>
        </div>
      )}
      <div className="content-wrapper">
        {children}
      </div>
    </div>
  );
};

export default NavigationTransition;