import os
import smtplib
from datetime import datetime, timedelta, timezone
from email.mime.text import MIMEText
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from itsdangerous import URLSafeTimedSerializer
from jose import JWTError, jwt
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.application.schemas import (
    GameTemplateCreate,
    OptionSchema,
    PasswordChange,
    UserCreate,
    UserUpdate,
)
from backend.application.security import hash_password, verify_password
from backend.database.database import (
    Background,
    Clue,
    GameTemplate,
    Hotspot,
    Interaction,
    Puzzle,
    Room,
    TemplateBackground,
    TemplateClue,
    TemplateHotspot,
    TemplateInteraction,
    TemplatePuzzle,
)
from backend.persistence.repository import (
    RoomParticipationRepository,
    RoomRepository,
    TaskRepository,
    UserRepository,
    delete_template,
    get_participation_repository,
    get_room_repository,
    get_templates_by_user,
    get_user_repository,
)

load_dotenv()

EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
SECRET_KEY = os.getenv("SECRET_KEY")
SALT = "reset-password-salt"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
serializer = URLSafeTimedSerializer(SECRET_KEY)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

allowed_types = {"multiple_choice", "text", "true_false"}


def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user_id(
    token: str = Depends(oauth2_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
):
    """get current user ID"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")

        # get id from email
        user = user_repo.get_user_by_email(user_repo.db, email)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        return user.id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


class HealthcheckResponse(BaseModel):
    status: str


class TaskCreate(BaseModel):
    title: str
    description: str
    completed: bool


class TaskResponse(BaseModel):
    id: int
    title: str
    completed: bool


class UserService:
    def __init__(self, repo: UserRepository):
        self.repo = repo

    def register_user(self, db: Session, user: UserCreate):
        existing_user = self.repo.get_user_by_email(db, user.email)
        if existing_user:
            raise ValueError("Email already registered")
        hashed_password = hash_password(user.password)
        new_user = self.repo.create_user(db, user.email, hashed_password, user.name)
        token = create_access_token(data={"sub": user.email})
        return {"user": new_user, "access_token": token}

    def authenticate_user(self, db: Session, email: str, password: str):
        user = self.repo.get_user_by_email(db, email)
        if not user or not verify_password(password, user.password):
            return None
        token = create_access_token({"sub": user.email})
        return {"access_token": token, "user": user}

    def get_profile(self, db: Session, email: str):
        user = self.repo.get_user_by_email(db, email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user

    # update user name
    def update_profile(self, db: Session, email: str, update: UserUpdate):
        user = self.repo.get_user_by_email(db, email)

        if update.email and update.email != user.email:
            existing_user = self.repo.get_user_by_email(db, update.email)
            if existing_user:
                raise HTTPException(status_code=400, detail="Email already in use")
            user.email = update.email

        if update.name:
            user.name = update.name

        db.commit()
        db.refresh(user)
        return user

    # change user password given the correct old password
    def change_password(self, db: Session, email: str, password_data: PasswordChange):
        user = self.repo.get_user_by_email(db, email)
        if not verify_password(password_data.old_password, user.password):
            raise HTTPException(status_code=400, detail="Old password is incorrect")

        user.password = hash_password(password_data.new_password)
        db.commit()
        db.refresh(user)
        return {"message": "Password updated successfully"}


class RoomService:
    def __init__(self, room_repo: RoomRepository):
        self.room_repo = room_repo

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
    ):
        return self.room_repo.create_room(
            name,
            description,
            time_limit,
            category,
            level,
            creator_id,
            is_active,
            expected_participants,
        )

    def generate_share_code(self, room_id: int, creator_id: int) -> dict:
        room = (
            self.room_repo.db.query(Room)
            .filter(Room.id == room_id, Room.creator_id == creator_id)
            .first()
        )

        if not room:
            raise HTTPException(
                status_code=404, detail="Room not found or access denied"
            )

        if not room.is_active:
            raise HTTPException(
                status_code=400, detail="Cannot generate code for inactive room"
            )

        try:
            room_code = self.room_repo.generate_and_set_room_code(room_id)
            return {
                "room_code": room_code,
                "message": "Share code generated successfully",
                "room_id": room_id,
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    def get_share_code(self, room_id: int, creator_id: int) -> dict:
        room_code = self.room_repo.get_room_share_code(room_id, creator_id)

        if room_code is None:
            raise HTTPException(
                status_code=404, detail="Room not found or no share code generated"
            )

        return {
            "room_code": room_code,
            "message": "Share code retrieved successfully",
            "room_id": room_id,
        }

    def validate_room_code(self, room_code: str) -> dict:
        room = self.room_repo.get_room_by_code(room_code)

        if not room:
            return {"valid": False, "message": "Room code not found", "room": None}

        if not room.is_active:
            return {"valid": False, "message": "Room is not active", "room": None}

        return {"valid": True, "room": room, "message": "Room code is valid"}

    def get_creator_rooms(self, creator_id: int):
        return self.room_repo.get_rooms_by_creator(creator_id)


class UserRoomService:
    def __init__(
        self, participation_repo: RoomParticipationRepository, room_repo: RoomRepository
    ):
        self.participation_repo = participation_repo
        self.room_repo = room_repo

    def join_room_by_code(self, user_id: int, room_code: str):
        room = self.room_repo.get_room_by_code(room_code)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        if not room.is_active:
            raise HTTPException(status_code=400, detail="Room is not active")

        # Prevent creators from joining their own games
        if room.creator_id == user_id:
            raise HTTPException(
                status_code=403, detail="Game creators cannot join their own games"
            )

        try:
            participation = self.participation_repo.join_room(user_id, room.id)
            return {
                "participation": participation,
                "room": room,
                "message": "Successfully joined room",
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))


def get_user_service(repo: UserRepository = Depends(get_user_repository)):
    return UserService(repo)


def get_room_service(repo: RoomRepository = Depends(get_room_repository)):
    return RoomService(repo)


def get_user_room_service(
    participation_repo: RoomParticipationRepository = Depends(
        get_participation_repository
    ),
    room_repo: RoomRepository = Depends(get_room_repository),
):
    return UserRoomService(participation_repo, room_repo)


def validate_puzzle_type(
    puzzle_type: str, options: Optional[List[OptionSchema]], answer: str
):
    if puzzle_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid puzzle type: {puzzle_type}. Allowed types are: {', '.join(allowed_types)}",
        )

    if puzzle_type in {"multiple_choice", "true_false"}:
        if not options or not isinstance(options, list):
            raise HTTPException(
                status_code=400, detail="Options must be provided for this puzzle type"
            )
        if answer not in [opt["text"] for opt in options]:
            raise HTTPException(
                status_code=400, detail="Answer must be one of the options"
            )

    return puzzle_type


def generate_reset_token(email: str):
    return serializer.dumps(email, salt=SALT)


def verify_reset_token(token: str, max_age: int = 3600):
    try:
        return serializer.loads(token, salt=SALT, max_age=max_age)
    except Exception:
        return None


def send_password_reset_email(email: str):
    token = generate_reset_token(email)
    link = f"http://localhost:3000/reset-password?token={token}"
    msg = MIMEText(f"Click to reset your password: {link}")
    msg["Subject"] = "Password Reset"
    msg["From"] = EMAIL_SENDER
    msg["To"] = email

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(EMAIL_SENDER, EMAIL_PASSWORD)
        smtp.send_message(msg)


class GameTemplateService:
    def __init__(self, repo):
        self.repo = repo  # usually gives access to get_user_by_email, etc.

    def save_game_template(self, data: GameTemplateCreate, user_id: int, db: Session):
        existing_template = (
            db.query(GameTemplate).filter(GameTemplate.room_id == data.room_id).first()
        )

        if existing_template:
            template = existing_template

            # delete existing template data
            db.query(TemplateHotspot).filter(
                TemplateHotspot.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateBackground).filter(
                TemplateBackground.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplatePuzzle).filter(
                TemplatePuzzle.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateClue).filter(
                TemplateClue.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateInteraction).filter(
                TemplateInteraction.template_id == template.id
            ).delete(synchronize_session=False)
            db.flush()

            template.name = data.name
            template.description = data.description
            template.category = data.category
            template.level = data.level
            template.time_limit = data.time_limit

        else:
            template = GameTemplate(
                room_id=data.room_id,
                name=data.name,
                description=data.description,
                category=data.category,
                level=data.level,
                time_limit=data.time_limit,
                creator_id=user_id,
            )
            db.add(template)
            db.flush()

        for bg in data.backgrounds:
            new_bg = TemplateBackground(
                template_id=template.id,
                image_path=bg.image_path,
                scene_name=bg.scene_name,
            )
            db.add(new_bg)
            db.flush()

            for hs in bg.hotspots:
                new_hs = TemplateHotspot(
                    template_id=template.id,
                    background_id=new_bg.id,
                    x=hs.x,
                    y=hs.y,
                    width=hs.width,
                    height=hs.height,
                    type=hs.type,
                    tooltip=hs.tooltip,
                    target_room_id=hs.target_room_id,
                    escape_message=hs.escape_message,
                    required_puzzles=hs.required_puzzles,
                )
                db.add(new_hs)
                db.flush()

                if hs.puzzle:
                    new_pz = TemplatePuzzle(
                        template_id=template.id,
                        question=hs.puzzle.question,
                        answer=hs.puzzle.answer,
                        type=hs.puzzle.type,
                        options=hs.puzzle.options,
                        image_path=hs.puzzle.image_path,
                    )
                    db.add(new_pz)
                    db.flush()
                    new_hs.puzzle_id = new_pz.id

                if hs.clue:
                    new_clue = TemplateClue(
                        template_id=template.id,
                        clue_text=hs.clue.clue_text,
                        unlock_time=hs.clue.unlock_time,
                        image_url=hs.clue.image_url,
                    )
                    db.add(new_clue)
                    db.flush()
                    new_hs.clue_id = new_clue.id

                if hs.interaction:
                    new_interaction = TemplateInteraction(
                        template_id=template.id,
                        title=hs.interaction.title,
                        interaction_text=hs.interaction.interaction_text,
                        image_url=hs.interaction.image_url,
                    )
                    db.add(new_interaction)
                    db.flush()
                    new_hs.interaction_id = new_interaction.id

        db.commit()
        return template

    def list_game_templates(self, user_id: int, db: Session):
        return get_templates_by_user(db, user_id)

    def get_game_template_by_id(self, template_id: int, user_id: int, db: Session):
        template = (
            db.query(GameTemplate)
            .filter(GameTemplate.id == template_id, GameTemplate.creator_id == user_id)
            .first()
        )

        if not template:
            raise HTTPException(
                status_code=404, detail="Template not found or not owned by user"
            )

        return template

    def delete_game_template(self, template_id: int, user_id: int, db: Session):
        game_template = self.get_game_template_by_id(template_id, user_id, db)
        if not game_template:
            raise HTTPException(status_code=404, detail="Game template not found")

        if game_template.creator_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to delete this template"
            )

        delete_template(db, game_template)
        return {"message": "Game template deleted successfully"}

    def load_template_into_room(self, template_id: int, user_id: int, db: Session):
        template = self.get_game_template_by_id(template_id, user_id, db)

        room = Room(
            name=f"{template.name} (Copy)",
            description=f"Room copied from template {template.id}",
            category=template.category,
            level=template.level,
            time_limit=template.time_limit,
            creator_id=user_id,
        )
        db.add(room)
        db.flush()

        background_id_map = {}
        for bg in template.backgrounds:
            new_bg = Background(
                room_id=room.id, image_path=bg.image_path, scene_name=bg.scene_name
            )
            db.add(new_bg)
            db.flush()

            background_id_map[bg.id] = new_bg.id

            for hs in bg.hotspots:
                new_hs = Hotspot(
                    background_id=new_bg.id,
                    x=hs.x,
                    y=hs.y,
                    width=hs.width,
                    height=hs.height,
                    type=hs.type,
                    tooltip=hs.tooltip,
                    target_room_id=background_id_map.get(hs.target_room_id),
                    escape_message=hs.escape_message,
                    required_puzzles=hs.required_puzzles,
                )
                db.add(new_hs)
                db.flush()

                if hs.puzzle:
                    new_pz = Puzzle(
                        room_id=room.id,
                        question=hs.puzzle.question,
                        answer=hs.puzzle.answer,
                        type=hs.puzzle.type,
                        options=hs.puzzle.options,
                        image_path=hs.puzzle.image_path,
                    )
                    new_hs.puzzle = new_pz
                    db.add(new_pz)

                if hs.clue:
                    new_clue = Clue(
                        room_id=room.id,
                        clue_text=hs.clue.clue_text,
                        unlock_time=hs.clue.unlock_time,
                        image_url=hs.clue.image_url,
                    )
                    new_hs.clue = new_clue
                    db.add(new_clue)

                if hs.interaction:
                    new_interaction = Interaction(
                        room_id=room.id,
                        title=hs.interaction.title,
                        interaction_text=hs.interaction.interaction_text,
                        image_url=hs.interaction.image_url,
                    )
                    new_hs.interaction = new_interaction
                    db.add(new_interaction)

        db.commit()
        return room


def get_game_template_service(repo=Depends(get_user_repository)):
    return GameTemplateService(repo)


# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)

    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)
