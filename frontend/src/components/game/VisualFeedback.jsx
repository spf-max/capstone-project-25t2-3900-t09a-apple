import React, { useState, useEffect, useRef } from 'react';
import './VisualFeedback.css';

// Particle effect for interactions
export const ParticleEffect = ({ x, y, type = 'success', isActive = false, onComplete }) => {
  const [particles, setParticles] = useState([]);
  
  useEffect(() => {
    if (isActive) {
      const newParticles = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        x: x,
        y: y,
        angle: (i * 30) * (Math.PI / 180),
        speed: 2 + Math.random() * 3,
        life: 1,
        size: 3 + Math.random() * 4
      }));
      
      setParticles(newParticles);
      
      const timer = setTimeout(() => {
        setParticles([]);
        if (onComplete) onComplete();
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [isActive, x, y, onComplete]);
  
  if (!isActive || particles.length === 0) return null;
  
  return (
    <div className="particle-container">
      {particles.map(particle => (
        <div
          key={particle.id}
          className={`particle particle-${type}`}
          style={{
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            '--angle': `${particle.angle}rad`,
            '--speed': particle.speed,
          }}
        />
      ))}
    </div>
  );
};

// Ripple effect for clicks
export const RippleEffect = ({ x, y, isActive = false, color = '#667eea' }) => {
  if (!isActive) return null;
  
  return (
    <div 
      className="ripple-effect"
      style={{
        left: x - 30,
        top: y - 30,
        '--ripple-color': color
      }}
    >
      <div className="ripple-circle"></div>
    </div>
  );
};

// Hover glow effect
export const HoverGlow = ({ children, glowColor = '#667eea', intensity = 'medium' }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className={`hover-glow hover-glow-${intensity} ${isHovered ? 'glowing' : ''}`}
      style={{ '--glow-color': glowColor }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {children}
    </div>
  );
};

// Progress indicator for actions
export const ProgressIndicator = ({ 
  progress = 0, 
  isActive = false, 
  type = 'circular',
  size = 'medium',
  color = '#667eea'
}) => {
  if (!isActive) return null;
  
  return (
    <div className={`progress-indicator progress-${type} progress-${size}`}>
      {type === 'circular' && (
        <svg className="progress-circle" viewBox="0 0 36 36">
          <path
            className="progress-bg"
            d="M18 2.0845
              a 15.9155 15.9155 0 0 1 0 31.831
              a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="2"
          />
          <path
            className="progress-fill"
            d="M18 2.0845
              a 15.9155 15.9155 0 0 1 0 31.831
              a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeDasharray={`${progress}, 100`}
            strokeLinecap="round"
          />
        </svg>
      )}
      
      {type === 'linear' && (
        <div className="progress-bar">
          <div 
            className="progress-fill-linear"
            style={{ 
              width: `${progress}%`,
              backgroundColor: color
            }}
          />
        </div>
      )}
      
      <div className="progress-text">
        {Math.round(progress)}%
      </div>
    </div>
  );
};

// Floating text feedback
export const FloatingText = ({ 
  text, 
  x, 
  y, 
  type = 'info', 
  isActive = false, 
  duration = 2000,
  onComplete 
}) => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    if (isActive) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onComplete) onComplete();
      }, duration);
      
      return () => clearTimeout(timer);
    }
  }, [isActive, duration, onComplete]);
  
  if (!isActive || !isVisible) return null;
  
  return (
    <div 
      className={`floating-text floating-text-${type}`}
      style={{
        left: x,
        top: y,
        '--duration': `${duration}ms`
      }}
    >
      {text}
    </div>
  );
};

// Interactive highlight effect
export const InteractiveHighlight = ({ 
  children, 
  isHighlighted = false, 
  pulseColor = '#667eea',
  pulseSpeed = 'normal'
}) => {
  return (
    <div 
      className={`interactive-highlight ${isHighlighted ? 'highlighted' : ''} pulse-${pulseSpeed}`}
      style={{ '--pulse-color': pulseColor }}
    >
      {children}
      {isHighlighted && <div className="highlight-overlay" />}
    </div>
  );
};

// Sound wave effect for audio feedback
export const SoundWaveEffect = ({ isActive = false, intensity = 'medium' }) => {
  if (!isActive) return null;
  
  return (
    <div className={`sound-wave sound-wave-${intensity}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <div 
          key={i} 
          className="wave-bar" 
          style={{ '--delay': `${i * 0.1}s` }}
        />
      ))}
    </div>
  );
};

// Main visual feedback manager
const VisualFeedback = ({ 
  type,
  isActive,
  position = { x: 0, y: 0 },
  config = {},
  onComplete
}) => {
  const feedbackMap = {
    particle: ParticleEffect,
    ripple: RippleEffect,
    floating: FloatingText,
    progress: ProgressIndicator,
    soundwave: SoundWaveEffect
  };
  
  const Component = feedbackMap[type];
  
  if (!Component) return null;
  
  return (
    <Component
      x={position.x}
      y={position.y}
      isActive={isActive}
      onComplete={onComplete}
      {...config}
    />
  );
};

export default VisualFeedback;