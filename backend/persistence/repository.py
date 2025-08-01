from datetime import datetime
from typing import List, Optional


from fastapi import Depends
from sqlalchemy.orm import Session, joinedload

from backend.application.security import hash_password
from backend.database.database import (
    Background,
    GameTemplate,
    Hotspot,
    Puzzle,
    Room,
    RoomParticipation,
    Task,
    TaskDatabase,
    User,
    get_db,
)


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_user_by_email(self, db: Session, email: str):
        return db.query(User).filter(User.email == email).first()

    def create_user(self, db: Session, email: str, password: str, name: str):
        user = User(email=email, name=name, password=password)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def update_user_password(self, db: Session, email: str, new_password: str):
        user = self.get_user_by_email(db, email)
        if user:
            user.password = hash_password(new_password)
            db.commit()
            db.refresh(user)
            return user


class RoomRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_room_by_code(self, room_code: str) -> Optional[Room]:
        return (
            self.db.query(Room)
            .options(joinedload(Room.creator))
            .filter(Room.room_code == room_code)
            .first()
        )

    def get_room_by_id(self, room_id: int) -> Optional[Room]:
        return self.db.query(Room).filter(Room.id == room_id).first()

    def create_room(
        self,
        name: str,
        description: str,
        time_limit: int,
        category: str,
        level: str,
        creator_id: int,
        is_active: bool = True,
        expected_participants: int = 25,
    ) -> Room:
        room = Room(
            name=name,
            description=description,
            time_limit=time_limit,
            category=category,
            level=level,
            creator_id=creator_id,
            is_active=is_active,
            room_code=None,
            expected_participants=expected_participants,
        )
        self.db.add(room)
        self.db.commit()
        self.db.refresh(room)
        return room

    def generate_and_set_room_code(self, room_id: int) -> str:
        room = self.get_room_by_id(room_id)
        if not room:
            raise ValueError("Room not found")

        if room.room_code:
            return room.room_code

        room_code = Room.generate_room_code()
        while self.get_room_by_code(room_code):
            room_code = Room.generate_room_code()

        room.room_code = room_code
        self.db.commit()
        self.db.refresh(room)
        return room_code

    def get_room_share_code(self, room_id: int, creator_id: int) -> Optional[str]:
        room = (
            self.db.query(Room)
            .filter(Room.id == room_id, Room.creator_id == creator_id)
            .first()
        )
        return room.room_code if room else None

    def get_rooms_by_creator(self, creator_id: int) -> List[Room]:
        return self.db.query(Room).filter(Room.creator_id == creator_id).all()


class RoomParticipationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_participation(
        self, user_id: int, room_id: int
    ) -> Optional[RoomParticipation]:
        return (
            self.db.query(RoomParticipation)
            .filter(
                RoomParticipation.user_id == user_id,
                RoomParticipation.room_id == room_id,
            )
            .first()
        )

    def join_room(self, user_id: int, room_id: int) -> RoomParticipation:
        existing = self.get_participation(user_id, room_id)

        if existing:
            raise ValueError("User has already joined this room")

        participation = RoomParticipation(
            user_id=user_id, room_id=room_id, is_active=True
        )
        self.db.add(participation)
        self.db.commit()
        self.db.refresh(participation)
        return participation

    def get_user_current_room(self, user_id: int) -> Optional[RoomParticipation]:
        return (
            self.db.query(RoomParticipation)
            .filter(RoomParticipation.user_id == user_id, RoomParticipation.is_active)
            .first()
        )

    def update_participation_progress(
        self,
        user_id: int,
        room_id: int,
        attempts: int,
        puzzles_solved: int,
        is_finished: bool,
        completion_time_seconds: Optional[int] = None,
    ) -> RoomParticipation:
        participation = self.get_participation(user_id, room_id)

        if not participation:
            raise ValueError("Participation not found")

        # Record actual game start time on first attempt
        if participation.total_attempts == 0 and attempts > 0:
            participation.game_started_at = datetime.utcnow()

        participation.total_attempts += attempts
        participation.puzzles_solved += puzzles_solved

        # Get total puzzles and escape requirement
        puzzle_count = self.db.query(Puzzle).filter_by(room_id=room_id).count()
        escape_hotspot = (
            self.db.query(Hotspot)
            .join(Hotspot.background)
            .filter(Background.room_id == room_id, Hotspot.type == "escape")
            .first()
        )

        required_to_escape = (
            escape_hotspot.required_puzzles
            if escape_hotspot and escape_hotspot.required_puzzles
            else puzzle_count
        )

        if (
            is_finished
            and participation.completed_at is None
            and participation.puzzles_solved >= required_to_escape
        ):
            participation.completed_at = datetime.utcnow()
            # Use provided completion time if available, otherwise calculate from timestamps
            if completion_time_seconds is not None:
                participation.completion_time_seconds = completion_time_seconds
                duration = completion_time_seconds
            else:
                # Use game_started_at if available, otherwise fall back to joined_at
                start_time = participation.game_started_at or participation.joined_at
                duration = (participation.completed_at - start_time).total_seconds()
                participation.completion_time_seconds = int(duration)
            # Fix success rate calculation: should be puzzles_solved / total_attempts, not required_to_escape / total_attempts
            # Keep as ratio (0-1) for compatibility with existing summary calculations
            participation.success_rate = (
                (participation.puzzles_solved / participation.total_attempts)
                if participation.total_attempts > 0
                else 0
            )
            room = self.db.query(Room).filter(Room.id == room_id).first()
            room_level = room.level if room else "easy"
            participation.score = compute_score(
                duration, participation.success_rate, required_to_escape, room_level
            )

            # Only count the user once in the summary, and exclude room creators
            if not participation.has_contributed_to_summary:
                room = self.db.query(Room).filter_by(id=room_id).first()
                # Don't count room creators in the summary statistics
                if room and room.creator_id != user_id:
                    room.completed_users += 1
                    room.total_success_rate += participation.success_rate
                participation.has_contributed_to_summary = True

            # Update user stats (but not for room creators playing their own games)
            user = self.db.query(User).filter_by(id=user_id).first()
            room = self.db.query(Room).filter_by(id=room_id).first()

            # Only award experience points if user is not the room creator
            if room and room.creator_id != user_id:
                user.total_score += participation.score
                user.level = get_level_from_score(user.total_score)

        self.db.commit()
        self.db.refresh(participation)
        return participation


def create_game_template(
    db: Session,
    name: str,
    description: str,
    creator_id: int,
    category: str,
    level: str,
    time_limit: int = 0,
) -> GameTemplate:
    template = GameTemplate(
        name=name,
        description=description,
        creator_id=creator_id,
        category=category,
        level=level,
        time_limit=time_limit,
    )
    db.add(template)
    db.flush()
    db.refresh(template)
    return template


def delete_template(db: Session, game_template: GameTemplate):
    db.delete(game_template)
    db.commit()


def get_templates_by_user(db: Session, user_id: int):
    return db.query(GameTemplate).filter(GameTemplate.creator_id == user_id).all()


def get_template_by_id(db: Session, template_id: int):
    return db.query(GameTemplate).filter(GameTemplate.id == template_id).first()


def get_user_repository(db: Session = Depends(get_db)):
    return UserRepository(db)


def get_room_repository(db: Session = Depends(get_db)):
    return RoomRepository(db)


def get_participation_repository(db: Session = Depends(get_db)):
    return RoomParticipationRepository(db)


def compute_score(
    duration: float, success_rate: float, required_puzzles: int, room_level: str
) -> int:
    # Bonus: less time gets higher multiplier (capped)
    time_bonus = max(0.5, min(2.0, 3000 / duration)) if duration > 0 else 2.0

    # Difficulty multiplier
    level_multiplier = {"easy": 1.0, "medium": 1.5, "difficult": 2.0}.get(
        room_level.lower(), 1.0
    )

    # Raw score with enhancement
    base_score = 1000 * success_rate * time_bonus * level_multiplier
    return int(base_score)


def get_level_from_score(total_score: int) -> int:
    level = 1
    threshold = 1000  # initial XP needed for level 2
    while level < 20 and total_score >= threshold:
        total_score -= threshold
        threshold = int(threshold * 1.5)
        level += 1
    return level


"""
def create_game_from_template(self, template, user_id: int, db: Session):
    original_room = db.query(Room).filter(Room.id == template.room_id).first()
    if not original_room:
        raise ValueError("Original room not found")
    new_room = Room(
        name=template.room.name,
        description=template.room.description,
        level=template.room.level,
        category=template.room.category,
        is_active=template.room.is_active,
        game_id=new_game.id
    )
    db.add(new_room)
    db.flush()
    
    # Clone background(s)
    for bg in template.room.backgrounds:
        new_bg = Background(
            room_id=new_room.id,
            image_path=bg.image_path,
            scene_name=bg.scene_name
        )
        db.add(new_bg)

    # Clone puzzle(s)
    for puzzle in template.room.puzzles:
        new_puzzle = Puzzle(
            room_id=new_room.id,
            question=puzzle.question,
            answer=puzzle.answer,
            type=puzzle.type,
            options=puzzle.options
        )
        db.add(new_puzzle)

    db.commit()
    db.refresh(new_game)
    return new_game
"""


class TaskRepository:
    def __init__(self, db: Session):
        self.db_layer = TaskDatabase(db)

    def create_task(self, title: str, completed: bool = False) -> Task:
        if not title or not title.strip():
            raise ValueError("Title can't be nothing")
        return self.db_layer.create_task(title=title, completed=completed)
