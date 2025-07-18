import { useState, useEffect } from 'react';
import { Clock, AlertTriangle, AlertCircle } from 'lucide-react';
import './GameTimer.css';

const GameTimer = ({ 
  timeLimitMinutes = 30, 
  onTimeUp, 
  onWarning, 
  isPaused = false,
  className = ''
}) => {
  const [timeLeft, setTimeLeft] = useState(timeLimitMinutes * 60); // Convert to seconds
  const [hasWarned10, setHasWarned10] = useState(false);
  const [hasWarned5, setHasWarned5] = useState(false);
  const [hasWarned1, setHasWarned1] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onTimeUp && onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaused, onTimeUp]);

  // Handle warnings
  useEffect(() => {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    
    if (minutes === 10 && seconds === 0 && !hasWarned10) {
      setHasWarned10(true);
      onWarning && onWarning('10 minutes remaining!', 'warning');
    } else if (minutes === 5 && seconds === 0 && !hasWarned5) {
      setHasWarned5(true);
      onWarning && onWarning('5 minutes remaining!', 'warning');
    } else if (minutes === 1 && seconds === 0 && !hasWarned1) {
      setHasWarned1(true);
      onWarning && onWarning('1 minute remaining!', 'critical');
    }
  }, [timeLeft, hasWarned10, hasWarned5, hasWarned1, onWarning]);

  // Format time display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate progress percentage
  const progressPercentage = (timeLeft / (timeLimitMinutes * 60)) * 100;

  // Determine timer status
  const getTimerStatus = () => {
    const minutes = Math.floor(timeLeft / 60);
    if (minutes >= 10) return 'normal';
    if (minutes >= 5) return 'warning';
    if (minutes >= 1) return 'critical';
    return 'danger';
  };

  const timerStatus = getTimerStatus();

  // Get appropriate icon based on status
  const getTimerIcon = () => {
    switch (timerStatus) {
      case 'critical':
      case 'danger':
        return <AlertTriangle size={16} />;
      case 'warning':
        return <AlertCircle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  return (
    <div className={`game-timer ${timerStatus} ${className}`}>
      <div className="timer-display">
        <div className="timer-icon">
          {getTimerIcon()}
        </div>
        <div className="timer-text">
          <div className="time-remaining">
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>
      
      <div className="timer-progress">
        <div className="timer-progress-bg" />
        <div 
          className={`timer-progress-bar ${timerStatus}`}
          style={{ 
            width: `${Math.max(0, Math.min(100, progressPercentage))}%`,
            minWidth: progressPercentage > 0 ? '2px' : '0px'
          }}
        />
      </div>

      {/* Pulse animation for critical time */}
      {timerStatus === 'danger' && (
        <div className="timer-pulse-overlay" />
      )}
    </div>
  );
};

export default GameTimer;