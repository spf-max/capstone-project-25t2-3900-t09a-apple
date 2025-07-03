from fastapi import APIRouter, Depends, HTTPException, Body, status
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.application.service import HealthcheckResponse, TaskResponse, TaskCreate, TaskService
from pydantic import BaseModel, EmailStr
from backend.application.service import UserService, get_user_service, get_current_user
from backend.application.schemas import UserCreate, UserResponse, UserLogin, UserOutput, UserUpdate, PasswordChange
from backend.database.database import Room
from typing import Optional
from typing import List
from backend.application.schemas import RoomCreate, RoomResponse, RoomUpdate
router = APIRouter()

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class RoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    level: str
    is_active: Optional[bool] = True

class RoomResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    category: str
    level: str
    is_active: bool

class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    category: Optional[str]
    level: Optional[str]
    is_active: Optional[bool]

# API endpoint for user registration
@router.post("/register")
def register_user(
    user: UserCreate = Body(...), #forces to receive a JSON object
    db: Session = Depends(get_db),
    service: UserService = Depends(get_user_service)
):
    print("➡️ Received registration for:", user.email, user.name)
    try:
        result = service.register_user(db, user)
        return {"access_token": result["access_token"], "token_type": "bearer", "user": result["user"]}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/protected")
def get_protected_route(current_user: str = Depends(get_current_user)):
    return {"message": f"Hello {current_user}"}

# API endpoint for user login
@router.post("/login")
def login_user(
    user: UserLogin = Body(...),
    db: Session = Depends(get_db),
    service: UserService = Depends(get_user_service)
):
    token = service.authenticate_user(db, user.email, user.password)
    if not token:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"access_token": token, "token_type": "bearer"}

# API endpoint for health check, no functionality, just to check if the server is running
@router.get("/healthcheck", response_model=HealthcheckResponse)
def healthcheck():
    return {"status": "ok"}

# Also no functionality, just to check if the server is running
@router.post("/tasks", response_model=TaskResponse)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    service = TaskService(db)
    service.create_task(task)

# API endpoint to update user profile
@router.put("/users/profile", response_model=UserOutput)
def update_user_profile(
    profile_data: UserUpdate = Body(...),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.update_profile(db, current_user, profile_data)

# API endpoint to change user password
@router.put("/users/change-password")
def change_password(
    password_data: PasswordChange = Body(...),
    db: Session = Depends(get_db),
    current_user: str = Depends(get_current_user),
    service: UserService = Depends(get_user_service)
):
    return service.change_password(db, current_user, password_data)

@router.post("/room", response_model=RoomResponse)
def create_room(
    room: RoomCreate = Body(...),
    db: Session = Depends(get_db)
):
    new_room = Room(**room.dict())
    db.add(new_room)
    db.commit()
    db.refresh(new_room)
    return new_room


@router.get("/rooms", response_model=List[RoomResponse])
def list_rooms(db: Session = Depends(get_db)):
    return db.query(Room).all()



@router.put("/room/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: int,
    room_data: RoomUpdate = Body(...),
    db: Session = Depends(get_db)
):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(404, "Room not found")

    updates = room_data.dict(exclude_unset=True)
    for key, val in updates.items():
        setattr(room, key, val)
    db.commit()
    db.refresh(room)
    return room

@router.delete("/room/{room_id}", status_code=status.HTTP_200_OK)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db),
):
    room = db.query(Room).filter(Room.id == room_id).first()

    if room is None:
        raise HTTPException(404, "Room is not found")
    
    db.delete(room)
    db.commit()
    return {"detail": "Room is deleted successfully"}