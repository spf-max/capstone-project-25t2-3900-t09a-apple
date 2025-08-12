import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Trophy, 
  Clock, 
  Target, 
  Star, 
  Award,
  TrendingUp,
  Zap,
  CheckCircle,
  X,
  User,
  Repeat
} from 'lucide-react';
import './PersonalResults.css';
import api from '../../utils/api';

const PersonalResults = ({ gameData, playerName, onClose, userId, participationId, sessionId, isAnonymous, currentGameData }) => {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [achievementsFetched, setAchievementsFetched] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    // Prevent re-initialization if already done
    if (initializedRef.current) {
      return;
    }
    initializedRef.current = true;
    
    // If we have current game data, use it directly for accurate results
    if (currentGameData) {
      setResults({
        playerName: playerName || 'Player',
        gameTitle: gameData?.room_name || 'Escape Room',
        completionTime: currentGameData.completionTime,
        puzzlesSolved: currentGameData.puzzlesSolved,
        totalPuzzles: currentGameData.totalPuzzles,
        attempts: currentGameData.totalAttempts,
        score: 3000, // Will be updated when we fetch from API for achievements
        successRate: Math.round(currentGameData.successRate),
        difficulty: gameData?.level || 'Medium',
        category: gameData?.category || 'Science',
        achievements: [], // Will be populated by API call if needed
        needsAchievementFetch: true // Flag to indicate we need to fetch achievements
      });
      setLoading(false);
      
      // Fetch achievements in the background
      if (isAnonymous && sessionId) {
        fetchAnonymousGameResults();
      } else if (userId && participationId) {
        // For registered users, fetch achievements specifically
        fetchGameResultsAchievements();
      }
    } else if (userId && participationId) {
      fetchGameResults();
    } else if (isAnonymous && sessionId) {
      fetchAnonymousGameResults();
    } else {
      // Fallback to simulated data if no API data available
      setTimeout(() => {
        const simulatedResults = {
          playerName: playerName || 'Player',
          gameTitle: gameData?.room_name || 'Escape Room',
          completionTime: Math.floor(Math.random() * 1800) + 300,
          puzzlesSolved: Math.floor(Math.random() * 5) + 8,
          totalPuzzles: 12,
          attempts: Math.floor(Math.random() * 15) + 10,
          score: Math.floor(Math.random() * 2000) + 1000,
          successRate: Math.floor(Math.random() * 30) + 70,
          difficulty: gameData?.level || 'Medium',
          category: gameData?.category || 'Science',
          achievements: [
            { name: 'First Escape', icon: Trophy, earned: true },
            { name: 'Speed Runner', icon: Zap, earned: Math.random() > 0.5 },
            { name: 'Puzzle Master', icon: Target, earned: Math.random() > 0.7 }
          ]
        };
        setResults(simulatedResults);
        setLoading(false);
      }, 1000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, participationId, sessionId, isAnonymous, currentGameData, gameData?.category, gameData?.level, gameData?.room_name, playerName]);

  const fetchGameResults = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getGameResult(userId, participationId);
      
      const mappedAchievements = data.achievements_earned.map(achievement => ({
        name: achievement.title,
        icon: getIconComponent(achievement.icon),
        earned: achievement.earned
      }));
      
      // Direct Speed Runner check based on completion time
      const speedRunnerEarned = data.completion_time < 300; // Less than 5 minutes
      
      // Add Speed Runner to achievements if earned and not already present
      let finalAchievements = [...mappedAchievements];
      if (speedRunnerEarned) {
        const hasSpeedRunner = mappedAchievements.some(a => a.name === 'Speed Runner');
        if (!hasSpeedRunner) {
          finalAchievements.push({
            name: 'Speed Runner',
            icon: getIconComponent('Zap'),
            earned: true
          });
        }
      }
      
      setResults({
        playerName: playerName || 'Player',
        gameTitle: gameData?.room_name || 'Escape Room',
        completionTime: data.completion_time,
        puzzlesSolved: data.puzzles_solved,
        totalPuzzles: data.total_puzzles,
        attempts: data.attempts,
        score: data.score,
        successRate: data.success_rate,
        difficulty: gameData?.level || 'Medium',
        category: gameData?.category || 'Science',
        achievements: finalAchievements
      });
    } catch (error) {
      console.error('Failed to fetch game results:', error);
      setError('Failed to load game results');
    } finally {
      setLoading(false);
    }
  }, [userId, participationId, playerName, gameData?.room_name, gameData?.level, gameData?.category]);

  const fetchGameResultsAchievements = useCallback(async () => {
    if (achievementsFetched) {
      return;
    }
    
    try {
      setAchievementsFetched(true);
      
      // Get all user achievements instead of just game-specific ones
      const achievementsData = await api.getUserAchievements();
      
      // Filter only earned achievements and map them
      const earnedAchievements = achievementsData.achievements
        .filter(achievement => achievement.earned)
        .map(achievement => ({
          name: achievement.title,
          icon: getIconComponent(achievement.icon),
          earned: achievement.earned
        }));
      
      // Also get the score from game result API
      const gameResultData = await api.getGameResult(userId, participationId);
      
      // Direct Speed Runner check based on game result completion time
      const speedRunnerEarned = gameResultData.completion_time < 300; // Less than 5 minutes
      
      // Add Speed Runner to achievements if earned and not already present
      let finalAchievements = [...earnedAchievements];
      if (speedRunnerEarned) {
        const hasSpeedRunner = earnedAchievements.some(a => a.name === 'Speed Runner');
        if (!hasSpeedRunner) {
          finalAchievements.push({
            name: 'Speed Runner',
            icon: getIconComponent('Zap'),
            earned: true
          });
        }
      }
      
      // Update the results with earned achievements and correct score
      setResults(prevResults => ({
        ...prevResults,
        achievements: finalAchievements,
        score: gameResultData.score // Use score from game result API
      }));
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
      // Keep existing results, just log the error
    }
  }, [achievementsFetched, userId, participationId]);

  const fetchAnonymousGameResults = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAnonymousGameResults(sessionId);
      
      const mappedAchievements = data.achievements_earned.map(achievement => ({
        name: achievement.title,
        icon: getIconComponent(achievement.icon),
        earned: achievement.earned
      }));
      
      // Direct Speed Runner check based on completion time
      const speedRunnerEarned = data.completion_time < 300; // Less than 5 minutes
      
      // Add Speed Runner to achievements if earned and not already present
      let finalAchievements = [...mappedAchievements];
      if (speedRunnerEarned) {
        const hasSpeedRunner = mappedAchievements.some(a => a.name === 'Speed Runner');
        if (!hasSpeedRunner) {
          finalAchievements.push({
            name: 'Speed Runner',
            icon: getIconComponent('Zap'),
            earned: true
          });
        }
      }
      
      setResults({
        playerName: playerName || 'Player',
        gameTitle: gameData?.room_name || 'Escape Room',
        completionTime: data.completion_time,
        puzzlesSolved: data.puzzles_solved,
        totalPuzzles: data.total_puzzles,
        attempts: data.total_attempts,
        score: data.score,
        successRate: data.success_rate,
        difficulty: gameData?.level || 'Medium',
        category: gameData?.category || 'Science',
        achievements: finalAchievements
      });
    } catch (error) {
      console.error('Failed to fetch anonymous game results:', error);
      setError('Failed to load game results');
    } finally {
      setLoading(false);
    }
  }, [sessionId, playerName, gameData?.room_name, gameData?.level, gameData?.category]);

  const getIconComponent = (iconName) => {
    const iconMap = {
      'Trophy': Trophy,
      'Star': Star,
      'Target': Target,
      'Zap': Zap,
      'Award': Award,
      'TrendingUp': TrendingUp,
      'CheckCircle': CheckCircle,
      'Repeat': Repeat
    };
    return iconMap[iconName] || Trophy;
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getScoreColor = (score) => {
    if (score >= 2500) return '#10b981'; // green
    if (score >= 2000) return '#f59e0b'; // yellow
    if (score >= 1500) return '#f97316'; // orange
    return '#6b7280'; // gray
  };

  const getSuccessRateColor = (rate) => {
    if (rate >= 90) return '#10b981';
    if (rate >= 80) return '#f59e0b';
    if (rate >= 70) return '#f97316';
    return '#ef4444';
  };

  if (loading) {
    return (
      <div className="personal-results-modal">
        <div className="results-content loading">
          <div className="loading-animation">
            <div className="loading-spinner"></div>
            <div className="loading-dots">
              <div className="dot dot1"></div>
              <div className="dot dot2"></div>
              <div className="dot dot3"></div>
            </div>
          </div>
          <div className="loading-text">
            <h3>Loading your results...</h3>
            <p>Please wait while we analyze your performance</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="personal-results-modal">
        <div className="results-content">
          <div className="results-header">
            <button className="close-button" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
          <div className="error-state">
            <h3>Error Loading Results</h3>
            <p>{error}</p>
            <button onClick={onClose} className="results-action-button">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="personal-results-modal">
      <div className="results-content">
        <div className="results-header">
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="results-body">
          <div className="results-player-info">
            <div className="results-player-icon">
              <User size={24} />
            </div>
            <div>
              <h2 className="results-player-name">{results.playerName}</h2>
              <p className="results-game-title">{results.gameTitle}</p>
            </div>
          </div>

          <div className="completion-banner">
            <div className="completion-icon">
              <Trophy size={32} />
            </div>
            <div className="completion-text">
              <h3>Congratulations!</h3>
              <p>You have successfully completed this escape room</p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">
                <Clock size={24} />
              </div>
              <div className="stat-content">
                <h4>Completion Time</h4>
                <p className="stat-value">{formatTime(results.completionTime)}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Target size={24} />
              </div>
              <div className="stat-content">
                <h4>Puzzles Solved</h4>
                <p className="stat-value">
                  {results.puzzlesSolved}/{results.totalPuzzles}
                </p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <TrendingUp size={24} />
              </div>
              <div className="stat-content">
                <h4>Success Rate</h4>
                <p 
                  className="stat-value"
                  style={{ color: getSuccessRateColor(results.successRate) }}
                >
                  {results.successRate}%
                </p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">
                <Star size={24} />
              </div>
              <div className="stat-content">
                <h4>Score Earned</h4>
                <p 
                  className="stat-value"
                  style={{ color: getScoreColor(results.score) }}
                >
                  {results.score} XP
                </p>
              </div>
            </div>
          </div>

          <div className="achievements-section">
            <h4 className="section-title">Achievements Earned</h4>
            <div className="achievements-list">
              {results.achievements.map((achievement, index) => {
                const IconComponent = achievement.icon;
                return (
                  <div 
                    key={index}
                    className={`achievement-item ${achievement.earned ? 'earned' : 'locked'}`}
                  >
                    <div className="achievement-icon">
                      <IconComponent size={20} />
                    </div>
                    <span className="achievement-name">{achievement.name}</span>
                    {achievement.earned && (
                      <div className="earned-indicator">
                        <CheckCircle size={16} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="game-details">
            <div className="detail-item">
              <span className="detail-label">Game Category:</span>
              <span className="detail-value">{results.category}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Difficulty:</span>
              <span className={`difficulty-badge ${results.difficulty.toLowerCase()}`}>
                {results.difficulty}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Total Attempts:</span>
              <span className="detail-value">{results.attempts}</span>
            </div>
          </div>
        </div>

        <div className="results-footer">
          <button className="results-action-button secondary" onClick={onClose}>
            Close Results
          </button>
        </div>
      </div>
    </div>
  );
};

export default PersonalResults;