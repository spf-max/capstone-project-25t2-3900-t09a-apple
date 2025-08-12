import { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  Users, 
  Clock, 
  TrendingUp, 
  Target,
  ArrowLeft,
  Loader2,
  AlertCircle
} from 'lucide-react';
import './GameSummary.css';
import api from '../../utils/api';

const GameSummary = ({ room, onBack }) => {
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await api.getRoomSummary(room.id);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load game summary');
    } finally {
      setIsLoading(false);
    }
  }, [room?.id]);

  useEffect(() => {
    if (room?.id) {
      loadSummary();
    }
  }, [room?.id, loadSummary]);

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getCompletionColor = (percentage) => {
    if (percentage >= 80) return '#10b981'; // green
    if (percentage >= 60) return '#f59e0b'; // yellow
    if (percentage >= 40) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  if (isLoading) {
    return (
      <div className="game-summary-container">
        <div className="summary-header">
          <button className="back-button" onClick={onBack}>
            <ArrowLeft size={20} />
            Back to Games
          </button>
          <h1 className="page-title">Game Summary</h1>
        </div>
        
        <div className="loading-container">
          <Loader2 className="spinning" size={40} />
          <p>Loading game summary...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="game-summary-container">
        <div className="summary-header">
          <button className="back-button" onClick={onBack}>
            <ArrowLeft size={20} />
            Back to Games
          </button>
          <h1 className="page-title">Game Summary</h1>
        </div>
        
        <div className="error-container">
          <AlertCircle size={40} />
          <p>{error}</p>
          <button className="retry-button" onClick={loadSummary}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="game-summary-container">
      <div className="summary-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={20} />
          Back to Games
        </button>
        <div className="header-content">
          <h1 className="page-title">Game Summary</h1>
          <h2 className="game-title">{room?.title}</h2>
          <div className="game-meta">
            <span className={`category-badge ${room?.category?.toLowerCase()}`}>
              {room?.category}
            </span>
            <span className={`summary-level-badge ${room?.level?.toLowerCase()}`}>
              {room?.level === 'Easy' && '⭐'}
              {room?.level === 'Medium' && '⭐⭐'}
              {room?.level === 'Hard' && '⭐⭐⭐'}
              {room?.level}
            </span>
          </div>
        </div>
      </div>

      <div className="summary-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <Users size={24} />
            </div>
            <div className="stat-content">
              <h3 className="stat-label">Completed Users</h3>
              <p className="stat-value">{summary?.completed_users || 0}</p>
              <p className="stat-subtitle">
                out of {summary?.expected_participants || 25} expected
              </p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Target size={24} />
            </div>
            <div className="stat-content">
              <h3 className="stat-label">Completion Rate</h3>
              <p 
                className="stat-value"
                style={{ color: getCompletionColor(summary?.completion_percentage || 0) }}
              >
                {summary?.completion_percentage?.toFixed(1) || 0}%
              </p>
              <p className="stat-subtitle">of expected participants</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <TrendingUp size={24} />
            </div>
            <div className="stat-content">
              <h3 className="stat-label">Average Success Rate</h3>
              <p className="stat-value">
                {summary?.average_success_rate?.toFixed(1) || 0}%
              </p>
              <p className="stat-subtitle">puzzle solving accuracy</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <h3 className="stat-label">Average Time</h3>
              <p className="stat-value">
                {formatTime(summary?.average_time_spent)}
              </p>
              <p className="stat-subtitle">to complete game</p>
            </div>
          </div>
        </div>

        <div className="completion-chart">
          <h3 className="chart-title">Completion Overview</h3>
          <div className="chart-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ 
                  width: `${summary?.completion_percentage || 0}%`,
                  backgroundColor: getCompletionColor(summary?.completion_percentage || 0)
                }}
              />
            </div>
            <div className="progress-labels">
              <span className="completed-count">
                {summary?.completed_users || 0} completed
              </span>
              <span className="remaining-count">
                {(summary?.expected_participants || 25) - (summary?.completed_users || 0)} remaining
              </span>
            </div>
          </div>
        </div>

        {summary?.completed_users === 0 && (
          <div className="no-data-message">
            <BarChart3 size={48} />
            <h3>No Completions Yet</h3>
            <p>This game hasn't been completed by any students yet. Share the PIN code with your students to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameSummary;