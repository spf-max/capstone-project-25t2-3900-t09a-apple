import json
from typing import Dict, List

from sqlalchemy.orm import Session

from backend.application.schemas import (
    AchievementOut,
    LevelProgressOut,
    UserAchievementsOut,
)
from backend.database.database import RoomParticipation, User


class AchievementService:
    def __init__(self, db: Session):
        self.db = db

    @staticmethod
    def get_achievement_definitions() -> List[Dict]:
        """Define all available achievements"""
        return [
            {
                "id": "first_escape",
                "title": "First Escape",
                "description": "Complete your first escape room",
                "icon": "Trophy",
                "rarity": "common",
                "points": 100,
                "check_func": lambda user, stats: user.total_score > 0,
            },
            {
                "id": "speed_runner",
                "title": "Speed Runner",
                "description": "Complete a room in under 5 minutes",
                "icon": "Zap",
                "rarity": "rare",
                "points": 300,
                "check_func": lambda user, stats: stats.get(
                    "fastest_completion", float("inf")
                )
                < 300,
            },
            {
                "id": "puzzle_master",
                "title": "Puzzle Master",
                "description": "Achieve 90% success rate in puzzles",
                "icon": "Target",
                "rarity": "epic",
                "points": 500,
                "check_func": lambda user, stats: stats.get("average_success_rate", 0)
                >= 0.9,
            },
            {
                "id": "level_5",
                "title": "Rising Star",
                "description": "Reach level 5",
                "icon": "Star",
                "rarity": "uncommon",
                "points": 250,
                "check_func": lambda user, stats: user.level >= 5,
            },
            {
                "id": "level_10",
                "title": "Expert Explorer",
                "description": "Reach level 10",
                "icon": "Award",
                "rarity": "rare",
                "points": 500,
                "check_func": lambda user, stats: user.level >= 10,
            },
            {
                "id": "score_5000",
                "title": "High Achiever",
                "description": "Earn 5,000 total points",
                "icon": "TrendingUp",
                "rarity": "epic",
                "points": 750,
                "check_func": lambda user, stats: user.total_score >= 5000,
            },
            {
                "id": "perfect_solver",
                "title": "Perfect Solver",
                "description": "Complete a room with 100% success rate",
                "icon": "CheckCircle",
                "rarity": "rare",
                "points": 400,
                "check_func": lambda user, stats: stats.get(
                    "has_perfect_completion", False
                ),
            },
            {
                "id": "persistent_player",
                "title": "Persistent Player",
                "description": "Complete 10 different rooms",
                "icon": "Repeat",
                "rarity": "uncommon",
                "points": 300,
                "check_func": lambda user, stats: stats.get("rooms_completed", 0) >= 10,
            },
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
            progressPercentage=max(progress_percentage, 0),
        )

    def get_user_stats(self, user: User) -> Dict:
        """Get user statistics for achievement calculation"""
        participations = (
            self.db.query(RoomParticipation)
            .filter(
                RoomParticipation.user_id == user.id,
                RoomParticipation.completed_at.isnot(None),
            )
            .all()
        )

        if not participations:
            return {
                "rooms_completed": 0,
                "average_success_rate": 0,
                "fastest_completion": float("inf"),
                "has_perfect_completion": False,
            }

        completion_times = []
        success_rates = []
        has_perfect = False

        for p in participations:
            if p.success_rate is not None:
                success_rates.append(p.success_rate)
                if p.success_rate >= 1.0:
                    has_perfect = True

            # Calculate completion time if available - prioritize accurate frontend time
            if p.completion_time_seconds is not None:
                # Use accurate completion time from frontend
                completion_times.append(p.completion_time_seconds)
            elif p.completed_at and p.joined_at:
                # Fallback to timestamp calculation
                start_time = p.game_started_at or p.joined_at
                time_diff = (p.completed_at - start_time).total_seconds()
                completion_times.append(time_diff)

        return {
            "rooms_completed": len(participations),
            "average_success_rate": (
                sum(success_rates) / len(success_rates) if success_rates else 0
            ),
            "fastest_completion": (
                min(completion_times) if completion_times else float("inf")
            ),
            "has_perfect_completion": has_perfect,
        }

    def get_user_achievements(self, user: User) -> UserAchievementsOut:
        """Get all achievements for a user"""
        user_stats = self.get_user_stats(user)
        achievement_definitions = self.get_achievement_definitions()
        earned_achievement_ids = self.get_user_earned_achievements(user)

        achievements = []
        for achievement_def in achievement_definitions:
            # Check if earned through dynamic calculation OR stored in database
            dynamic_earned = achievement_def["check_func"](user, user_stats)
            stored_earned = achievement_def["id"] in earned_achievement_ids
            earned = dynamic_earned or stored_earned

            achievements.append(
                AchievementOut(
                    id=achievement_def["id"],
                    title=achievement_def["title"],
                    description=achievement_def["description"],
                    icon=achievement_def["icon"],
                    earned=earned,
                    rarity=achievement_def["rarity"],
                    points=achievement_def["points"],
                )
            )

        level_progress = self.calculate_level_progress(user)

        return UserAchievementsOut(
            achievements=achievements, level_progress=level_progress
        )

    def get_game_result_achievements(
        self, user: User, participation: RoomParticipation
    ) -> List[AchievementOut]:
        """Get newly earned achievements from a completed game"""
        # Get user stats before this completion
        old_stats = self.get_user_stats(user)

        # Simulate what achievements were earned before
        achievement_definitions = self.get_achievement_definitions()
        old_achievements = set()

        for achievement_def in achievement_definitions:
            if achievement_def["check_func"](user, old_stats):
                old_achievements.add(achievement_def["id"])

        # Get current achievements after completion
        current_stats = self.get_user_stats(user)
        current_achievements = set()

        for achievement_def in achievement_definitions:
            if achievement_def["check_func"](user, current_stats):
                current_achievements.add(achievement_def["id"])

        # Find newly earned achievements
        newly_earned = current_achievements - old_achievements

        new_achievements = []
        for achievement_def in achievement_definitions:
            if achievement_def["id"] in newly_earned:
                new_achievements.append(
                    AchievementOut(
                        id=achievement_def["id"],
                        title=achievement_def["title"],
                        description=achievement_def["description"],
                        icon=achievement_def["icon"],
                        earned=True,
                        rarity=achievement_def["rarity"],
                        points=achievement_def["points"],
                    )
                )

        return new_achievements

    def check_speed_runner_achievement(
        self, user: User, completion_time_seconds: int
    ) -> bool:
        """Directly check if user should get Speed Runner achievement based on completion time"""
        if completion_time_seconds < 300:  # Less than 5 minutes
            # Check if user already has this achievement
            existing_achievements = self.get_user_achievements(user)
            for achievement in existing_achievements.achievements:
                if achievement.id == "speed_runner" and achievement.earned:
                    return False

            # Award the achievement by returning True
            return True
        else:
            return False

    def get_user_earned_achievements(self, user: User) -> List[str]:
        """Get list of achievement IDs that user has earned"""
        try:
            return json.loads(user.earned_achievements or "[]")
        except (json.JSONDecodeError, TypeError):
            return []

    def award_achievement(self, user: User, achievement_id: str) -> bool:
        """Award an achievement to a user. Returns True if newly awarded, False if already had it."""
        earned_achievements = self.get_user_earned_achievements(user)

        if achievement_id in earned_achievements:
            return False

        earned_achievements.append(achievement_id)
        user.earned_achievements = json.dumps(earned_achievements)
        self.db.commit()

        return True


def get_achievement_service(db: Session) -> AchievementService:
    """Dependency injection for AchievementService"""
    return AchievementService(db)
