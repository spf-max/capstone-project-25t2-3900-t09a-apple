from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.persistence.repository import TaskRepository, UserRepository, get_user_repository
from backend.application.schemas import UserCreate, UserUpdate, PasswordChange, OptionSchema
from fastapi import Depends, HTTPException
from jose import JWTError,jwt
from datetime import datetime, timedelta
from fastapi.security import OAuth2PasswordBearer
from typing import List, Optional
from backend.database.database import get_db   
from backend.database.database import Room   
from fastapi import APIRouter
from backend.application.schemas import (
    RoomCreate,      
    RoomResponse,    
    RoomUpdate       
)
router = APIRouter(prefix="/rooms", tags=["rooms"])




SECRET_KEY = "4f2a7e2be6c4723caaefdb3d6cbb4ed56e0e1e45d8b9cbfe9832cc45f3e7ae3c"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

allowed_types = {"multiple_choice", "text", "true_false"}

def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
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
        new_user = self.repo.create_user(db, user.email, user.password, user.name)
        token = create_access_token(data={"sub": user.email})
        return {"user": new_user, "access_token": token}

    def authenticate_user(self, db: Session, email: str, password: str):
        user = self.repo.get_user_by_email(db, email)
        if not user or password != user.password:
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
        if password_data.old_password != user.password:
            raise HTTPException(status_code=400, detail="Old password is incorrect")
        
        user.password = password_data.new_password
        db.commit()
        db.refresh(user)
        return {"message": "Password updated successfully"}

def get_user_service(repo: UserRepository = Depends(get_user_repository)):
    return UserService(repo)

def validate_puzzle_type(puzzle_type: str, options: Optional[List[OptionSchema]], answer: str):
    if puzzle_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"Invalid puzzle type: {puzzle_type}. Allowed types are: {', '.join(allowed_types)}")

    if puzzle_type in {"multiple_choice", "true_false"}:
        if not options or not isinstance(options, list):
            raise HTTPException(status_code=400, detail="Options must be provided for this puzzle type")
        if answer not in [opt['text'] for opt in options]:
            raise HTTPException(status_code=400, detail="Answer must be one of the options")
    
    return puzzle_type
# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)
    
    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)
def get_db_session():                                 
    """
    Dependency: provide a database session and ensure it's closed afterwards.
    """
    db = get_db()
    try:
        yield db
    finally:
        db.close()


class RoomService:                                    
    """
    Business logic for Room CRUD.
    """
    def __init__(self, db: Session):
        self.db = db

    def create_room(self, room_in: RoomCreate) -> Room:
        """
        Create a new Room, including backgrounds & hotspots.
        """
        db_room = Room(
            name=room_in.name,
            description=room_in.description,
            category=room_in.category,
            level=room_in.level,
            is_active=room_in.is_active,
            time_limit=room_in.time_limit,
            backgrounds=room_in.backgrounds,           
            hotspots_by_bg=room_in.hotspots_by_bg      
        )
        self.db.add(db_room)
        self.db.commit()
        self.db.refresh(db_room)
        return db_room

    def get_room(self, room_id: int) -> Room:         
        """
        Fetch a Room by ID.
        """
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        return room

    def update_room(self, room_id: int, room_in: RoomUpdate) -> Room: 
        """
        Update Room fields. Only provided fields will be changed.
        """
        room = self.get_room(room_id)
        for field, value in room_in.dict(exclude_unset=True).items():
            setattr(room, field, value)
        self.db.commit()
        self.db.refresh(room)
        return room

    def delete_room(self, room_id: int) -> None:      
        """
        Delete a Room by ID.
        """
        room = self.get_room(room_id)
        self.db.delete(room)
        self.db.commit()




@router.post("/", response_model=RoomResponse)      
def create_room_endpoint(
    payload: RoomCreate,
    db: Session = Depends(get_db_session)
):
    """
    Create a new Room.
    """
    service = RoomService(db)
    return service.create_room(payload)


@router.get("/{room_id}", response_model=RoomResponse)  
def get_room_endpoint(
    room_id: int,
    db: Session = Depends(get_db_session)
):
    """
    Get a Room by its ID.
    """
    service = RoomService(db)
    return service.get_room(room_id)


@router.put("/{room_id}", response_model=RoomResponse)  
def update_room_endpoint(
    room_id: int,
    payload: RoomUpdate,
    db: Session = Depends(get_db_session)
):
    """
    Update an existing Room.
    """
    service = RoomService(db)
    return service.update_room(room_id, payload)


@router.delete("/{room_id}")                         
def delete_room_endpoint(
    room_id: int,
    db: Session = Depends(get_db_session)
):
    """
    Delete a Room.
    """
    service = RoomService(db)
    service.delete_room(room_id)
    return {"detail": "Room deleted"}

  