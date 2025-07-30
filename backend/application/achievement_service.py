from typing import List, Dict
from sqlalchemy.orm import Session
from backend.database.database import User, RoomParticipation
from backend.application.schemas import AchievementOut, LevelProgressOut, UserAchievementsOut, GameResultOut

class AchievementService:
    def __init__(self, db: Session):
        self.db = db
    
    @staticmethod
    def get_achievement_definitions() -> List[Dict]:
        """Define all available achievements"""
        return [
            {
                'id': 'first_escape',
                'title': 'First Escape',
                'description': 'Complete your first escape room',
                'icon': 'Trophy',
                'rarity': 'common',
                'points': 100,
                'check_func': lambda user, stats: user.total_score > 0
            },
            {
                'id': 'speed_runner',
                'title': 'Speed Runner', 
                'description': 'Complete a room in under 5 minutes',
                'icon': 'Zap',
                'rarity': 'rare',
                'points': 300,
                'check_func': lambda user, stats: stats.get('fastest_completion', float('inf')) < 300
            },
            {
                'id': 'puzzle_master',
                'title': 'Puzzle Master',
                'description': 'Achieve 90% success rate in puzzles', 
                'icon': 'Target',
                'rarity': 'epic',
                'points': 500,
                'check_func': lambda user, stats: stats.get('average_success_rate', 0) >= 90
            },
            {
                'id': 'level_5',
                'title': 'Rising Star',
                'description': 'Reach level 5',
                'icon': 'Star',
                'rarity': 'uncommon', 
                'points': 250,
                'check_func': lambda user, stats: user.level >= 5
            },
            {
                'id': 'level_10',
                'title': 'Expert Explorer',
                'description': 'Reach level 10',
                'icon': 'Award',
                'rarity': 'rare',
                'points': 500,
                'check_func': lambda user, stats: user.level >= 10
            },
            {
                'id': 'score_5000',
                'title': 'High Achiever', 
                'description': 'Earn 5,000 total points',
                'icon': 'TrendingUp',
                'rarity': 'epic',
                'points': 750,
                'check_func': lambda user, stats: user.total_score >= 5000
            },
            {
                'id': 'perfect_solver',
                'title': 'Perfect Solver',
                'description': 'Complete a room with 100% success rate',
                'icon': 'CheckCircle',
                'rarity': 'rare',
                'points': 400,
                'check_func': lambda user, stats: stats.get('has_perfect_completion', False)
            },
            {
                'id': 'persistent_player',
                'title': 'Persistent Player', 
                'description': 'Complete 10 different rooms',
                'icon': 'Repeat',
                'rarity': 'uncommon',
                'points': 300,
                'check_func': lambda user, stats: stats.get('rooms_completed', 0) >= 10
            }
        ]
    
    def calculate_level_progress(self, user: User) -> LevelProgressOut:
        """Calculate user's level and XP progress using backend logic"""
        total_score = user.total_score or 0
        
        level = 1
        threshold = 1000
        current_level_score = total_score
        
        # Find current level and remaining score (matches frontend logic)
        while level < 20 and current_level_score >= threshold:
            current_level_score -= threshold
            threshold = int(threshold * 1.5)
            level += 1
        
        progress_percentage = 0
        if level < 20:
            progress_percentage = (current_level_score / threshold) * 100
        else:
            progress_percentage = 100
            
        return LevelProgressOut(
            currentLevel=level,
            currentXP=max(current_level_score, 0),
            nextLevelXP=threshold if level < 20 else 0,
            progressPercentage=max(progress_percentage, 0)
        )
    
    def get_user_stats(self, user: User) -> Dict:
        """Get user statistics for achievement calculation"""
        participations = self.db.query(RoomParticipation).filter(
            RoomParticipation.user_id == user.id,
            RoomParticipation.completed_at.isnot(None)
        ).all()
        
        if not participations:
            return {
                'rooms_completed': 0,
                'average_success_rate': 0,
                'fastest_completion': float('inf'),
                'has_perfect_completion': False
            }
        
        completion_times = []
        success_rates = []
        has_perfect = False
        
        for p in participations:
            if p.success_rate is not None:
                success_rates.append(p.success_rate)
                if p.success_rate >= 100:
                    has_perfect = True
            
            # Calculate completion time if available
            if p.completed_at and p.joined_at:
                time_diff = (p.completed_at - p.joined_at).total_seconds()
                completion_times.append(time_diff)
        
        return {
            'rooms_completed': len(participations),
            'average_success_rate': sum(success_rates) / len(success_rates) if success_rates else 0,
            'fastest_completion': min(completion_times) if completion_times else float('inf'),
            'has_perfect_completion': has_perfect
        }
    
    def get_user_achievements(self, user: User) -> UserAchievementsOut:
        """Get all achievements for a user"""
        user_stats = self.get_user_stats(user)
        achievement_definitions = self.get_achievement_definitions()
        
        achievements = []
        for achievement_def in achievement_definitions:
            earned = achievement_def['check_func'](user, user_stats)
            achievements.append(AchievementOut(
                id=achievement_def['id'],
                title=achievement_def['title'],
                description=achievement_def['description'],
                icon=achievement_def['icon'],
                earned=earned,
                rarity=achievement_def['rarity'],
                points=achievement_def['points']
            ))
        
        level_progress = self.calculate_level_progress(user)
        
        return UserAchievementsOut(
            achievements=achievements,
            level_progress=level_progress
        )
    
    def get_game_result_achievements(self, user: User, participation: RoomParticipation) -> List[AchievementOut]:
        """Get newly earned achievements from a completed game"""
        # Get user stats before this completion
        old_stats = self.get_user_stats(user)
        
        # Simulate what achievements were earned before
        achievement_definitions = self.get_achievement_definitions()
        old_achievements = set()
        
        for achievement_def in achievement_definitions:
            if achievement_def['check_func'](user, old_stats):
                old_achievements.add(achievement_def['id'])
        
        # Get current achievements after completion
        current_stats = self.get_user_stats(user)
        current_achievements = set()
        
        for achievement_def in achievement_definitions:
            if achievement_def['check_func'](user, current_stats):
                current_achievements.add(achievement_def['id'])
        
        # Find newly earned achievements
        newly_earned = current_achievements - old_achievements
        
        new_achievements = []
        for achievement_def in achievement_definitions:
            if achievement_def['id'] in newly_earned:
                new_achievements.append(AchievementOut(
                    id=achievement_def['id'],
                    title=achievement_def['title'],
                    description=achievement_def['description'],
                    icon=achievement_def['icon'],
                    earned=True,
                    rarity=achievement_def['rarity'],
                    points=achievement_def['points']
                ))
        
        return new_achievements

def get_achievement_service(db: Session) -> AchievementService:
    """Dependency injection for AchievementService"""
    return AchievementService(db)