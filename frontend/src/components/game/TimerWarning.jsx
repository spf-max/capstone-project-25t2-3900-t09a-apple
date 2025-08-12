import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, AlertCircle, X } from 'lucide-react';
import './TimerWarning.css';

const TimerWarning = ({ 
  message, 
  type = 'warning', 
  duration = 5000,
  onClose 
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  const handleClose = useCallback(() => {
    setIsAnimating(false);
    setTimeout(() => {
      setIsVisible(false);
      onClose && onClose();
    }, 300);
  }, [onClose]);

  useEffect(() => {
    // Start animation
    setIsAnimating(true);
    
    // Auto-close after duration
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, handleClose]);

  const getIcon = () => {
    switch (type) {
      case 'critical':
        return <AlertTriangle size={20} />;
      case 'warning':
        return <AlertCircle size={20} />;
      default:
        return <AlertCircle size={20} />;
    }
  };

  if (!isVisible) return null;

  return (
    <div className={`timer-warning ${type} ${isAnimating ? 'animate-in' : 'animate-out'}`}>
      <div className="warning-content">
        <div className="warning-icon">
          {getIcon()}
        </div>
        <div className="warning-message">
          {message}
        </div>
        <button 
          className="warning-close"
          onClick={handleClose}
          aria-label="Close warning"
        >
          <X size={16} />
        </button>
      </div>
      
      <div className="warning-progress">
        <div 
          className="warning-progress-bar"
          style={{ 
            animation: `warningProgress ${duration}ms linear forwards` 
          }}
        />
      </div>
    </div>
  );
};

export default TimerWarning;