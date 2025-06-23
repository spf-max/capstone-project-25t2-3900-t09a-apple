from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.application.service import HealthcheckResponse, TaskResponse, TaskCreate, TaskService
from pydantic import BaseModel, EmailStr
from backend.application.service import UserService, get_user_service
from backend.application.schemas import UserCreate, UserResponse, UserLogin

router = APIRouter()

class UserCreate(BaseModel):
    email: EmailStr
    password: str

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
