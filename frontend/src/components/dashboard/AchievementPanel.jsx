import { useState, useEffect } from 'react';
import { 
  Trophy, 
  Star, 
  Target,
  Zap, 
  Award,
  TrendingUp,
  CheckCircle,
  Repeat,
  RefreshCw
} from 'lucide-react';
import './AchievementPanel.css';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';

const AchievementPanel = ({ user }) => {
  const { refreshUserProfile } = useAuth();
  const [achievements, setAchievements] = useState([]);
  const [levelProgress, setLevelProgress] = useState({
    currentLevel: 1,
    currentXP: 0,
    nextLevelXP: 1000,
    progressPercentage: 0
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserAchievements();
    }
  }, [user]);

  // Add effect to refresh data when component becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        // Refresh both user profile and achievements when page becomes visible
        handleRefreshData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);

  const fetchUserAchievements = async () => {
    try {
      setLoading(true);
      const data = await api.getUserAchievements();
      
      // Map achievements to include icon components
      const mappedAchievements = data.achievements.map(achievement => ({
        ...achievement,
        icon: getIconComponent(achievement.icon)
      }));
      
      setAchievements(mappedAchievements);
      setLevelProgress(data.level_progress);
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
      // Fallback to empty data
      setAchievements([]);
      setLevelProgress({
        currentLevel: user?.level || 1,
        currentXP: 0,
        nextLevelXP: 1000,
        progressPercentage: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshData = async () => {
    if (isRefreshing) return; // Prevent multiple simultaneous refreshes
    
    try {
      setIsRefreshing(true);
      
      console.log('🔄 [DEBUG] Starting data refresh...');
      console.log('🔄 [DEBUG] User before refresh:', user);
      
      // First refresh the user profile to get updated XP and level
      const updatedProfile = await refreshUserProfile();
      console.log('🔄 [DEBUG] Updated profile from API:', updatedProfile);
      
      // Then fetch the latest achievements data
      await fetchUserAchievements();
      
      console.log('✅ Refreshed user profile and achievements data');
    } catch (error) {
      console.error('❌ Failed to refresh data:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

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

  const getRarityColor = (rarity) => {
    switch (rarity) {
      case 'common': return '#64748b';
      case 'uncommon': return '#16a34a';
      case 'rare': return '#3b82f6';
      case 'epic': return '#a855f7';
      case 'legendary': return '#eab308';
      default: return '#64748b';
    }
  };

  const getRarityBackground = (rarity) => {
    switch (rarity) {
      case 'common': return '#f1f5f9';
      case 'uncommon': return '#dcfce7';
      case 'rare': return '#dbeafe';
      case 'epic': return '#f3e8ff';
      case 'legendary': return '#fef3c7';
      default: return '#f1f5f9';
    }
  };

  return (
    <div className="achievement-panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Trophy size={24} />
          Achievements & Progress
        </h2>
        <button 
          className="refresh-button"
          onClick={handleRefreshData}
          disabled={isRefreshing}
          title="Refresh achievements and XP data"
        >
          <RefreshCw 
            size={18} 
            className={isRefreshing ? 'spinning' : ''}
          />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="level-section">
        <div className="level-info">
          <div className="achievement-level-badge">
            <Star size={20} />
            Level {levelProgress.currentLevel}
          </div>
          <div className="score-info">
            <span className="total-score">{user?.total_score || 0} XP</span>
          </div>
        </div>
        
        <div className="level-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${levelProgress.progressPercentage}%` }}
            />
          </div>
          <div className="progress-text">
            <span>{Math.floor(levelProgress.currentXP)} / {Math.floor(levelProgress.nextLevelXP)} XP</span>
            <span>Next Level</span>
          </div>
        </div>
      </div>

      <div className="achievements-section">
        <h3 className="section-title">Achievements</h3>
        {loading ? (
          <div className="loading-state">
            <p>Loading achievements...</p>
          </div>
        ) : (
          <div className="achievements-grid">
            {achievements.map((achievement) => {
              const IconComponent = achievement.icon;
              return (
                <div 
                  key={achievement.id} 
                  className={`achievement-card ${achievement.earned ? 'earned' : 'locked'}`}
                  style={{
                    borderColor: achievement.earned ? getRarityColor(achievement.rarity) : '#e2e8f0',
                    background: achievement.earned ? getRarityBackground(achievement.rarity) : '#f8fafc'
                  }}
                >
                  <div className="achievement-icon" style={{
                    color: achievement.earned ? getRarityColor(achievement.rarity) : '#94a3b8'
                  }}>
                    <IconComponent size={24} />
                  </div>
                  <div className="achievement-content">
                    <h4 className="achievement-title">{achievement.title}</h4>
                    <p className="achievement-description">{achievement.description}</p>
                    <div className="achievement-meta">
                      <span 
                        className="achievement-rarity"
                        style={{ color: getRarityColor(achievement.rarity) }}
                      >
                        {achievement.rarity.charAt(0).toUpperCase() + achievement.rarity.slice(1)}
                      </span>
                      <span className="achievement-points">+{achievement.points} XP</span>
                    </div>
                  </div>
                  {achievement.earned && (
                    <div className="earned-badge">
                      <Award size={16} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AchievementPanel;