import { useState, useEffect } from 'react';
import { Star, Trophy, TrendingUp, Zap } from 'lucide-react';
import './UserProgressTracker.css';

const UserProgressTracker = ({ user, gameCompletion }) => {
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [previousLevel, setPreviousLevel] = useState(null);
  const [scoreAnimation, setScoreAnimation] = useState(false);

  useEffect(() => {
    if (user && previousLevel !== null && user.level > previousLevel) {
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 3000);
    }
    setPreviousLevel(user?.level || 1);
  }, [user?.level]);

  useEffect(() => {
    if (gameCompletion?.score) {
      setScoreAnimation(true);
      setTimeout(() => setScoreAnimation(false), 1000);
    }
  }, [gameCompletion?.score]);

  const calculateLevelProgress = () => {
    if (!user) return { percentage: 0, currentXP: 0, nextLevelXP: 1000 };
    
    const currentLevel = user.level || 1;
    const totalScore = user.total_score || 0;
    
    const baseXP = 1000;
    const nextLevelXP = baseXP * Math.pow(1.5, currentLevel);
    const currentLevelXP = currentLevel > 1 ? baseXP * Math.pow(1.5, currentLevel - 1) : 0;
    
    const currentXP = totalScore - currentLevelXP;
    const xpForNextLevel = nextLevelXP - currentLevelXP;
    const percentage = Math.min((currentXP / xpForNextLevel) * 100, 100);

    return {
      percentage,
      currentXP: Math.max(currentXP, 0),
      nextLevelXP: xpForNextLevel
    };
  };

  const progress = calculateLevelProgress();

  if (!user) return null;

  return (
    <>
      <div className="user-progress-tracker">
        <div className="user-info-section">
          <div className="user-avatar-small">
            <Star size={16} />
          </div>
          <div className="user-details">
            <span className="user-name">{user.name}</span>
            <div className="level-info">
              <span className="level-badge">LV {user.level || 1}</span>
              <span className={`score-display ${scoreAnimation ? 'animate' : ''}`}>
                {user.total_score || 0} XP
              </span>
            </div>
          </div>
        </div>

        <div className="progress-section">
          <div className="progress-bar-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
            <div className="progress-text">
              {Math.floor(progress.currentXP)} / {Math.floor(progress.nextLevelXP)} XP
            </div>
          </div>
        </div>

        {gameCompletion && (
          <div className="game-completion-stats">
            <div className="completion-item">
              <Trophy size={14} />
              <span>+{gameCompletion.score || 0} XP</span>
            </div>
            <div className="completion-item">
              <TrendingUp size={14} />
              <span>{gameCompletion.success_rate || 0}% Success</span>
            </div>
            <div className="completion-item">
              <Zap size={14} />
              <span>{gameCompletion.total_attempts || 0} Attempts</span>
            </div>
          </div>
        )}
      </div>

      {showLevelUp && (
        <div className="level-up-notification">
          <div className="level-up-content">
            <div className="level-up-icon">
              <Star size={32} />
            </div>
            <div className="level-up-text">
              <h3>Level Up!</h3>
              <p>You reached Level {user.level}!</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserProgressTracker;