from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: EmailStr


class RoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    time_limit: int
    category: str
    level: str
    is_active: Optional[bool] = True
    expected_participants: Optional[int] = 25
    backgrounds: Optional[List[str]] = []
    background_names: Optional[dict] = {}
    hotspots_by_bg: Optional[dict] = {}

    model_config = ConfigDict(from_attributes=True)


class RoomResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    time_limit: int
    category: str
    level: str
    is_active: bool
    room_code: Optional[str] = None
    creator_id: int
    created_at: datetime
    creator: UserResponse

    model_config = ConfigDict(from_attributes=True)


class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    time_limit: int
    category: Optional[str]
    level: Optional[str]
    is_active: Optional[bool]

    model_config = ConfigDict(from_attributes=True)


class RoomCodeJoin(BaseModel):
    room_code: str


class RoomParticipationResponse(BaseModel):
    id: int
    user_id: int
    room_id: int
    joined_at: datetime
    is_active: bool
    last_activity: datetime
    user: UserResponse
    room: RoomResponse

    model_config = ConfigDict(from_attributes=True)


class RoomCodeValidation(BaseModel):
    valid: bool
    room: Optional[RoomResponse] = None
    message: str

    model_config = ConfigDict(from_attributes=True)


class ParticipantInfo(BaseModel):
    user_id: int
    user_name: str
    user_email: str
    joined_at: datetime
    last_activity: datetime
    is_active: bool


class ParticipationProgressUpdate(BaseModel):
    attempts: int
    puzzles_solved: int
    is_finished: bool = False
    completion_time_seconds: Optional[int] = None


# Input schema for updating user profile
class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None


# Output schema for updating user profile
class UserOutput(BaseModel):
    id: int
    name: str
    email: EmailStr
    total_score: Optional[int] = 0
    level: Optional[int] = 1

    model_config = ConfigDict(from_attributes=True)


# Schema for password change
class PasswordChange(BaseModel):
    old_password: str
    new_password: str


# Output schema for option
class OptionSchema(BaseModel):
    text: str
    id: str


class OptionCreate(BaseModel):
    text: str


class HotspotBase(BaseModel):
    background_id: int
    x: float
    y: float
    width: float
    height: float
    type: str = "interactive"
    tooltip: Optional[str] = None
    target_room_id: Optional[int] = None
    puzzle_id: Optional[int] = None
    clue_id: Optional[int] = None
    interaction_id: Optional[int] = None
    required_puzzles: Optional[int] = None
    escape_message: Optional[str] = None


class HotspotCreate(HotspotBase):
    pass


class HotspotUpdate(BaseModel):
    x: Optional[float]
    y: Optional[float]
    width: Optional[float]
    height: Optional[float]
    type: Optional[str]
    tooltip: Optional[str] = None
    puzzle_id: Optional[int]
    clue_id: Optional[int]
    interaction_id: Optional[int]
    required_puzzles: Optional[int] = None
    escape_message: Optional[str] = None


class HotspotOut(BaseModel):
    id: int
    background_id: int
    x: float
    y: float
    width: float
    height: float
    type: str
    tooltip: Optional[str] = None
    target_room_id: Optional[int] = None
    puzzle_id: Optional[int] = None
    clue_id: Optional[int] = None
    interaction_id: Optional[int] = None
    required_puzzles: Optional[int] = None
    escape_message: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# Schema for puzzle
class PuzzleBase(BaseModel):
    type: str
    question: str
    options: Optional[List[OptionCreate]] = None
    answer: str
    image_path: Optional[str] = None


class PuzzleCreate(PuzzleBase):
    room_id: int


class PuzzleUpdate(BaseModel):
    type: Optional[str] = None
    question: Optional[str] = None
    options: Optional[List[OptionCreate]] = None
    answer: Optional[str] = None
    image_path: Optional[str] = None


# Output schema for puzzle
class PuzzleOut(PuzzleBase):
    id: int
    room_id: int
    options: Optional[List[OptionSchema]] = None  # ✅ include option IDs

    model_config = ConfigDict(from_attributes=True)


# Schema for clue
class ClueBase(BaseModel):
    clue_text: str
    image_url: Optional[str] = None
    unlock_time: int


class ClueCreate(ClueBase):
    room_id: int


class ClueUpdate(BaseModel):
    clue_text: Optional[str] = None
    image_url: Optional[str] = None
    unlock_time: Optional[int] = None


class ClueOut(ClueBase):
    id: int
    room_id: int

    model_config = ConfigDict(from_attributes=True)


# Schema for interaction
class InteractionBase(BaseModel):
    title: str
    interaction_text: str
    image_url: Optional[str] = None


class InteractionCreate(InteractionBase):
    room_id: int


class InteractionUpdate(BaseModel):
    title: Optional[str] = None
    interaction_text: Optional[str] = None
    image_url: Optional[str] = None


class InteractionOut(InteractionBase):
    id: int
    room_id: int

    model_config = ConfigDict(from_attributes=True)


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str


class TemplatePuzzleCreate(BaseModel):
    type: str
    question: str
    options: Optional[List[str]] = None
    answer: str
    image_path: Optional[str] = None


class TemplateClueCreate(BaseModel):
    clue_text: str
    unlock_time: int
    image_url: Optional[str] = None


class TemplateInteractionCreate(BaseModel):
    title: str
    interaction_text: str
    image_url: Optional[str] = None


class TemplateHotspotCreate(BaseModel):
    x: float
    y: float
    width: float
    height: float
    type: str
    tooltip: Optional[str] = None
    puzzle: Optional[TemplatePuzzleCreate] = None
    clue: Optional[TemplateClueCreate] = None
    interaction: Optional[TemplateInteractionCreate] = None
    target_room_id: Optional[int] = None  # target_background_id
    escape_message: Optional[str] = None
    required_puzzles: Optional[int] = None


class TemplatePuzzleOut(BaseModel):
    id: int
    question: str
    answer: str
    type: str
    options: Optional[List[str]] = None
    image_path: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TemplateClueOut(BaseModel):
    id: int
    clue_text: str
    unlock_time: int
    image_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TemplateInteractionOut(BaseModel):
    id: int
    title: str
    interaction_text: str
    image_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TemplateHotspotOut(BaseModel):
    id: int
    x: float
    y: float
    width: float
    height: float
    type: str
    tooltip: Optional[str] = None
    puzzle: Optional[TemplatePuzzleOut] = None
    clue: Optional[TemplateClueOut] = None
    interaction: Optional[TemplateInteractionOut] = None
    target_room_id: Optional[int] = None  # target_background_id
    escape_message: Optional[str] = None
    required_puzzles: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class TemplateBackgroundCreate(BaseModel):
    image_path: str
    scene_name: str
    hotspots: List[TemplateHotspotCreate]


class GameTemplateCreate(BaseModel):
    room_id: int
    name: str
    description: Optional[str] = None
    category: str
    level: str
    time_limit: int = 0
    backgrounds: List[TemplateBackgroundCreate]


class TemplateBackgroundOut(BaseModel):
    id: int
    image_path: str
    scene_name: str
    hotspots: List[TemplateHotspotOut]

    model_config = ConfigDict(from_attributes=True)


class GameTemplateOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    category: str
    level: str
    time_limit: int = 0
    backgrounds: List[TemplateBackgroundOut]

    model_config = ConfigDict(from_attributes=True)


class StudentRoomInfo(BaseModel):
    room_id: int
    room_name: str
    room_description: Optional[str]
    room_code: str
    teacher_name: str
    joined_at: datetime
    is_active: bool
    last_activity: datetime


class ShareCodeResponse(BaseModel):
    room_code: str
    message: str
    room_id: int


# Schema for room summary
class RoomSummaryOut(BaseModel):
    room_id: int
    completed_users: int
    average_success_rate: float
    expected_participants: Optional[int] = None
    completion_percentage: Optional[float] = None
    average_time_spent: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


# Achievement system schemas
class AchievementOut(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    earned: bool
    rarity: str
    points: int


class LevelProgressOut(BaseModel):
    currentLevel: int
    currentXP: int
    nextLevelXP: int
    progressPercentage: float


class UserAchievementsOut(BaseModel):
    achievements: List[AchievementOut]
    level_progress: LevelProgressOut


class GameResultOut(BaseModel):
    completion_time: int
    puzzles_solved: int
    total_puzzles: int
    attempts: int
    score: int
    success_rate: float
    achievements_earned: List[AchievementOut]
