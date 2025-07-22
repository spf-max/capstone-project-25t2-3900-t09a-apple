from sqlalchemy.orm import Session, joinedload
<<<<<<< Updated upstream
from backend.database.database import Task, TaskDatabase, User, Room, RoomParticipation, SessionLocal, get_db, Story, Clue  
=======
from backend.database.database import Task, TaskDatabase, User, Room, RoomParticipation, SessionLocal, get_db, GameTemplate, Story, Clue  
>>>>>>> Stashed changes
from typing import List, Optional
from fastapi import Depends
from datetime import datetime
from backend.application.schemas import StoryCreate, ClueCreate
import uuid, shutil
from pathlib import Path
from fastapi import UploadFile

UPLOAD_FOLDER = Path(__file__).parent.parent / "uploads" / "clues"
UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)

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
            user.password = new_password
            db.commit()
            db.refresh(user)
            return user


class RoomRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_room_by_code(self, room_code: str) -> Optional[Room]:
        return self.db.query(Room).options(joinedload(Room.creator)).filter(Room.room_code == room_code).first()

    def get_room_by_id(self, room_id: int) -> Optional[Room]:
        return self.db.query(Room).filter(Room.id == room_id).first()

    def create_room(self, name: str, description: str, time_limit: int, category: str, level: str, creator_id: int, is_active: bool = True) -> Room:
        room = Room(
            name=name,
            description=description,
            time_limit=time_limit,
            category=category,
            level=level,
            creator_id=creator_id,
            is_active=is_active,
            room_code=None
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
        room = self.db.query(Room).filter(
            Room.id == room_id,
            Room.creator_id == creator_id
        ).first()
        return room.room_code if room else None

    def get_rooms_by_creator(self, creator_id: int) -> List[Room]:
        return self.db.query(Room).filter(Room.creator_id == creator_id).all()


    def get_rooms_by_creator(self, creator_id: int) -> List[Room]:
        return self.db.query(Room).filter(Room.creator_id == creator_id).all()


class RoomParticipationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_participation(self, user_id: int, room_id: int) -> Optional[RoomParticipation]:
        return self.db.query(RoomParticipation).filter(
            RoomParticipation.user_id == user_id,
            RoomParticipation.room_id == room_id
    ).first()

    def join_room(self, user_id: int, room_id: int) -> RoomParticipation:
        existing = self.get_participation(user_id, room_id)

        if existing:
            raise ValueError("User has already joined this room")

        participation = RoomParticipation(
            user_id=user_id,
            room_id=room_id,
            is_active=True
        )
        self.db.add(participation)
        self.db.commit()
        self.db.refresh(participation)
        return participation

    def get_user_current_room(self, user_id: int) -> Optional[RoomParticipation]:
        return self.db.query(RoomParticipation).filter(
            RoomParticipation.user_id == user_id,
            RoomParticipation.is_active == True
        ).first()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_user_repository(db: Session = Depends(get_db)):
    return UserRepository(db)

def get_room_repository(db: Session = Depends(get_db)):
    return RoomRepository(db)

def get_participation_repository(db: Session = Depends(get_db)):
    return RoomParticipationRepository(db)

class TaskRepository:
    def __init__(self, db: Session):
        self.db_layer = TaskDatabase(db)

    def create_task(self, title: str, completed: bool = False) -> Task:
        if not title or not title.strip():
            raise ValueError("Title can't be nothing")
        return self.db_layer.create_task(title=title, completed=completed)

class StoryRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, story_data: StoryCreate) -> Story:
        obj = Story(**story_data.dict())
        self.db.add(obj); self.db.commit(); self.db.refresh(obj)
        return obj

    def list_by_room(self, room_id: int) -> List[Story]:
        return self.db.query(Story).filter(Story.room_id == room_id).all()
    
def get_story_repository(db: Session = Depends(get_db)) -> StoryRepository:
    return StoryRepository(db)

class ClueRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, clue_data: ClueCreate) -> Clue:
        obj = Clue(**clue_data.dict())
        self.db.add(obj); self.db.commit(); self.db.refresh(obj)
        return obj

    def list_by_room(self, room_id: int) -> List[Clue]:
        return self.db.query(Clue).filter(Clue.room_id == room_id).all()

def get_clue_repository(db: Session = Depends(get_db)) -> ClueRepository:
    return ClueRepository(db)

def save_and_get_url(file: UploadFile) -> str:
    """
    Stores the client's uploaded UploadFile to disk and returns an access URL under the /uploads path.
    """
    ext = Path(file.filename).suffix or ""
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_FOLDER / filename

    with open(dest, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    return f"/uploads/clues/{filename}"
