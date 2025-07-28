import { useState, useEffect } from 'react';
import { 
  Trophy, 
  Star, 
  Target, 
  Zap, 
  Award,
  TrendingUp,
  Clock,
  Users
} from 'lucide-react';
import './AchievementPanel.css';

const AchievementPanel = ({ user }) => {
  const [achievements, setAchievements] = useState([]);
  const [levelProgress, setLevelProgress] = useState({
    currentLevel: 1,
    currentXP: 0,
    nextLevelXP: 1000,
    progressPercentage: 0
  });

  useEffect(() => {
    if (user) {
      calculateLevelProgress();
      generateAchievements();
    }
  }, [user]);

  const calculateLevelProgress = () => {
    const currentLevel = user?.level || 1;
    const totalScore = user?.total_score || 0;
    
    // Use backend's exact logic for level calculation
    const getXPProgress = (totalScore) => {
      let level = 1;
      let threshold = 1000;
      let currentLevelScore = totalScore;
      
      // Find current level and remaining score (matches backend logic)
      while (level < 20 && currentLevelScore >= threshold) {
        currentLevelScore -= threshold;
        threshold = Math.floor(threshold * 1.5);
        level++;
      }
      
      return {
        currentLevel: level,
        currentXP: currentLevelScore,
        xpForNextLevel: level < 20 ? threshold : 0,
        progress: level < 20 ? (currentLevelScore / threshold) * 100 : 100
      };
    };

    const progress = getXPProgress(totalScore);

    setLevelProgress({
      currentLevel: progress.currentLevel,
      currentXP: Math.max(progress.currentXP, 0),
      nextLevelXP: progress.xpForNextLevel,
      progressPercentage: Math.max(progress.progress, 0)
    });
  };

  const generateAchievements = () => {
    const totalScore = user?.total_score || 0;
    const level = user?.level || 1;
    
    const achievementsList = [
      {
        id: 'first_escape',
        title: 'First Escape',
        description: 'Complete your first escape room',
        icon: Trophy,
        earned: totalScore > 0,
        rarity: 'common',
        points: 100
      },
      {
        id: 'speed_runner',
        title: 'Speed Runner',
        description: 'Complete a room in under 5 minutes',
        icon: Zap,
        earned: false, // This would need real timing data
        rarity: 'rare',
        points: 300
      },
      {
        id: 'puzzle_master',
        title: 'Puzzle Master',
        description: 'Achieve 90% success rate in puzzles',
        icon: Target,
        earned: false, // This would need real success rate data
        rarity: 'epic',
        points: 500
      },
      {
        id: 'level_5',
        title: 'Rising Star',
        description: 'Reach level 5',
        icon: Star,
        earned: level >= 5,
        rarity: 'uncommon',
        points: 250
      },
      {
        id: 'level_10',
        title: 'Expert Explorer',
        description: 'Reach level 10',
        icon: Award,
        earned: level >= 10,
        rarity: 'rare',
        points: 500
      },
      {
        id: 'score_5000',
        title: 'High Achiever',
        description: 'Earn 5,000 total points',
        icon: TrendingUp,
        earned: totalScore >= 5000,
        rarity: 'epic',
        points: 750
      }
    ];

    setAchievements(achievementsList);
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

        <div className="stats-summary">
          <div className="stat-item">
            <Users size={16} />
            <span>Achievements Earned</span>
            <strong>{achievements.filter(a => a.earned).length}/{achievements.length}</strong>
          </div>
          <div className="stat-item">
            <Target size={16} />
            <span>Total XP Earned</span>
            <strong>{user?.total_score || 0}</strong>
          </div>
          <div className="stat-item">
            <Star size={16} />
            <span>Current Level</span>
            <strong>{user?.level || 1}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AchievementPanel;