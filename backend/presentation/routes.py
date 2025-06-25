from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.application.service import HealthcheckResponse, TaskResponse, TaskCreate, TaskService
from pydantic import BaseModel, EmailStr
from backend.application.service import UserService, get_user_service
from backend.application.schemas import UserCreate, UserResponse, UserLogin
from pydantic import BaseModel
from backend.database.database import Room
from typing import Optional

router = APIRouter()

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    is_active: Optional[bool]

@router.post("/register")
def register_user(
    user: UserCreate = Body(...), #forces to receive a JSON object
    service: UserService = Depends(get_user_service)
):
    print("➡️ Received registration for:", user.email)
    try:
        return service.register_user(user)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/login", response_model=UserResponse)
def login_user(
    user: UserLogin = Body(...),
    service: UserService = Depends(get_user_service)
):
    authenticated_usr = service.authenticate_user(user.email, user.password)
    if not authenticated_usr:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return authenticated_usr

@router.get("/healthcheck", response_model=HealthcheckResponse)
def healthcheck():
    return {"status": "ok"}

@router.post("/tasks", response_model=TaskResponse)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    service = TaskService(db)
    service.create_task(task)


@router.put("/room/{room_id}")
def update_room(
    room_id: int,
    room_data: RoomUpdate = Body(...),
    db: Session = Depends(get_db)
):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    update_fields = room_data.dict(exclude_unset=True)
    if not update_fields:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    for key, value in update_fields.items():
        setattr(room, key, value)

    db.commit()
    db.refresh(room)
    return room