import secrets
import string
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
)

# from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import Session, declarative_base, relationship, sessionmaker

Base = declarative_base()
# Database setup
DATABASE_URL = "sqlite:///./tasks.db"

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}  # SQLite-specific
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# =========================
# MODELS
# =========================


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, index=True, nullable=False)
    password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.now(timezone.utc))

    # fields for achievements tracking
    total_score = Column(Integer, default=0)
    level = Column(Integer, default=1)
    earned_achievements = Column(
        Text, default="[]"
    )  # JSON string of earned achievement IDs

    created_rooms = relationship("Room", back_populates="creator")
    room_participations = relationship("RoomParticipation", back_populates="user")
    templates = relationship(
        "GameTemplate", back_populates="creator", cascade="all, delete-orphan"
    )


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String)
    time_limit = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    category = Column(String, nullable=False)
    level = Column(String, nullable=False)
    room_code = Column(String, unique=True, nullable=True, index=True)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.now(timezone.utc))

    puzzles = relationship(
        "Puzzle", back_populates="room", cascade="all, delete-orphan"
    )
    clues = relationship("Clue", back_populates="room", cascade="all, delete-orphan")
    interactions = relationship(
        "Interaction", back_populates="room", cascade="all, delete-orphan"
    )
    creator = relationship("User", back_populates="created_rooms")
    participants = relationship(
        "RoomParticipation", back_populates="room", cascade="all, delete-orphan"
    )
    backgrounds = relationship(
        "Background", back_populates="room", cascade="all, delete-orphan"
    )

    # fields for achievements tracking and game summary stats
    completed_users = Column(Integer, default=0)
    total_success_rate = Column(Float, default=0.0)
    total_completion_time = Column(Float, default=0.0)
    # expected_participants default to 25, to match the approximate number of students in a tutorial class
    expected_participants = Column(Integer, default=25, nullable=True)

    @staticmethod
    def generate_room_code():
        # generate room code
        return "".join(secrets.choice(string.digits) for _ in range(4))


class RoomParticipation(Base):
    __tablename__ = "room_participations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    joined_at = Column(DateTime, default=datetime.now(timezone.utc))  # first joined
    completed_at = Column(DateTime, nullable=True)
    game_started_at = Column(DateTime, nullable=True)  # actual game start time
    completion_time_seconds = Column(
        Integer, nullable=True
    )  # accurate completion time from frontend
    is_active = Column(Boolean, default=True)

    # fields for achievements tracking
    total_attempts = Column(Integer, default=0)
    puzzles_solved = Column(Integer, default=0)
    success_rate = Column(Float, default=0.0)
    score = Column(Integer, default=0)
    has_contributed_to_summary = Column(
        Boolean, default=False
    )  # prevent double counting

    user = relationship("User", back_populates="room_participations")
    room = relationship("Room", back_populates="participants")


class Background(Base):
    __tablename__ = "backgrounds"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    image_path = Column(String, nullable=False)  # Path or URL to the background image
    scene_name = Column(String, nullable=True)

    room = relationship("Room", back_populates="backgrounds")
    hotspots = relationship(
        "Hotspot",
        back_populates="background",
        cascade="all, delete-orphan",
        foreign_keys="[Hotspot.background_id]",
    )


class Hotspot(Base):
    __tablename__ = "hotspots"

    id = Column(Integer, primary_key=True, index=True)
    background_id = Column(Integer, ForeignKey("backgrounds.id"), nullable=False)
    x = Column(Float, nullable=False)
    y = Column(Float, nullable=False)
    width = Column(Float, nullable=False)
    height = Column(Float, nullable=False)
    target_room_id = Column(Integer, ForeignKey("backgrounds.id"), nullable=True)
    type = Column(String, nullable=False, default="interactive")
    tooltip = Column(String, nullable=True)
    puzzle_id = Column(Integer, ForeignKey("puzzles.id"), nullable=True)
    clue_id = Column(Integer, ForeignKey("clues.id"), nullable=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    # Escape hotspot specific fields
    required_puzzles = Column(Integer, nullable=True)
    escape_message = Column(String, nullable=True)

    background = relationship(
        "Background", back_populates="hotspots", foreign_keys=[background_id]
    )
    target_background = relationship("Background", foreign_keys=[target_room_id])


class Puzzle(Base):
    __tablename__ = "puzzles"

    id = Column(Integer, primary_key=True, index=True)
    # Once the hotspot feature is implemented, foreign key should also include hotspot_id
    room_id = Column(
        Integer, ForeignKey("rooms.id"), nullable=False
    )  # Foreign key to Room
    type = Column(
        String, nullable=False
    )  # e.g., 'multiple_choice', 'text', 'true_false'
    question = Column(String, nullable=False)
    options = Column(JSON, nullable=True)
    answer = Column(String, nullable=False)
    image_path = Column(String, nullable=True)
    room = relationship("Room", back_populates="puzzles")

    def to_dict(self):
        return {
            "id": self.id,
            "type": self.type,
            "question": self.question,
            "answer": self.answer,
            "options": self.options,
            "image_path": self.image_path,
        }

    @staticmethod
    def assign_options_id(options):
        new_options = []
        for i, opt in enumerate(options):
            opt_id = str(uuid.uuid4())
            new_options.append({"id": opt_id, **opt})
        return new_options


class Clue(Base):
    __tablename__ = "clues"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    clue_text = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)
    unlock_time = Column(Integer, default=0)

    room = relationship("Room", back_populates="clues")

    def to_dict(self):
        return {
            "id": self.id,
            "room_id": self.room_id,
            "clue_text": self.clue_text,
            "image_url": self.image_url,
            "unlock_time": self.unlock_time,
        }


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    title = Column(String, nullable=False)
    interaction_text = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)

    room = relationship("Room", back_populates="interactions")

    def to_dict(self):
        return {
            "id": self.id,
            "room_id": self.room_id,
            "title": self.title,
            "interaction_text": self.interaction_text,
            "image_url": self.image_url,
        }


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    completed = Column(Boolean, default=False)


class PreviewSession(Base):
    __tablename__ = "preview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.now(timezone.utc))

    room = relationship("Room")


class GameTemplate(Base):
    __tablename__ = "game_templates"

    id = Column(Integer, primary_key=True, index=True)  # template_id
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False, unique=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category = Column(String, nullable=False)
    level = Column(String, nullable=False)
    time_limit = Column(Integer, default=0)

    creator = relationship("User", back_populates="templates")
    backgrounds = relationship(
        "TemplateBackground", back_populates="template", cascade="all, delete-orphan"
    )


class TemplateBackground(Base):
    __tablename__ = "template_backgrounds"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("game_templates.id"), nullable=False)
    image_path = Column(String, nullable=False)
    scene_name = Column(String, nullable=False)

    template = relationship("GameTemplate", back_populates="backgrounds")
    hotspots = relationship(
        "TemplateHotspot",
        back_populates="background",
        cascade="all, delete-orphan",
        foreign_keys="TemplateHotspot.background_id",
    )


class TemplateHotspot(Base):
    __tablename__ = "template_hotspots"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("game_templates.id"), nullable=False)
    background_id = Column(
        Integer, ForeignKey("template_backgrounds.id"), nullable=False
    )
    x = Column(Float, nullable=False)
    y = Column(Float, nullable=False)
    width = Column(Float, nullable=False)
    height = Column(Float, nullable=False)
    type = Column(String, nullable=False, default="interactive")
    tooltip = Column(String, nullable=True)
    puzzle_id = Column(Integer, ForeignKey("template_puzzles.id"), nullable=True)
    clue_id = Column(Integer, ForeignKey("template_clues.id"), nullable=True)
    interaction_id = Column(
        Integer, ForeignKey("template_interactions.id"), nullable=True
    )
    target_room_id = Column(
        Integer, ForeignKey("template_backgrounds.id"), nullable=True
    )
    escape_message = Column(String, nullable=True)
    required_puzzles = Column(Integer, nullable=True)

    background = relationship(
        "TemplateBackground", back_populates="hotspots", foreign_keys=[background_id]
    )
    target_background = relationship(
        "TemplateBackground", foreign_keys=[target_room_id]
    )
    puzzle = relationship(
        "TemplatePuzzle",
        back_populates="hotspot",
        cascade="all, delete-orphan",
        uselist=False,
        single_parent=True,
    )
    clue = relationship(
        "TemplateClue",
        back_populates="hotspot",
        cascade="all, delete-orphan",
        uselist=False,
        single_parent=True,
    )
    interaction = relationship(
        "TemplateInteraction",
        back_populates="hotspot",
        cascade="all, delete-orphan",
        uselist=False,
        single_parent=True,
    )


class TemplatePuzzle(Base):
    __tablename__ = "template_puzzles"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("game_templates.id"), nullable=False)
    question = Column(String, nullable=False)
    answer = Column(String, nullable=False)
    type = Column(String, nullable=False)
    options = Column(JSON, nullable=True)
    image_path = Column(String, nullable=True)

    hotspot = relationship("TemplateHotspot", back_populates="puzzle", uselist=False)


class TemplateClue(Base):
    __tablename__ = "template_clues"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("game_templates.id"), nullable=False)
    clue_text = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)
    unlock_time = Column(Integer, nullable=False)

    hotspot = relationship("TemplateHotspot", back_populates="clue", uselist=False)


class TemplateInteraction(Base):
    __tablename__ = "template_interactions"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("game_templates.id"), nullable=False)
    title = Column(String, nullable=False)
    interaction_text = Column(Text, nullable=False)
    image_url = Column(String, nullable=True)

    hotspot = relationship(
        "TemplateHotspot", back_populates="interaction", uselist=False
    )


class AnonymousGameSession(Base):
    __tablename__ = "anonymous_game_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, nullable=False, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    student_name = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.now(timezone.utc))

    # Game progress data
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    completion_time_seconds = Column(Integer, nullable=True)
    puzzles_solved = Column(Integer, default=0)
    total_attempts = Column(Integer, default=0)
    success_rate = Column(Float, default=0.0)
    is_finished = Column(Boolean, default=False)

    room = relationship("Room")


# =========================
# DATABASE UTILITIES
# =========================


def create_tables():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class TaskDatabase:
    def __init__(self, db: Session):
        self.db = db

    def create_task(self, title: str, completed: bool) -> Task:
        task = Task(title=title, completed=completed)
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task
