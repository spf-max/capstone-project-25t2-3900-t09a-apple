from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from backend.database.database import get_db
from backend.application.service import HealthcheckResponse, TaskResponse, TaskCreate, TaskService
from pydantic import BaseModel, EmailStr
from backend.application.service import UserService, get_user_service, get_current_user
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
        result = service.register_user(user)
        return {"access_token": result["access_token"], "token_type": "bearer", "user": result["user"]}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/protected")
def get_protected_route(current_user: str = Depends(get_current_user)):
    return {"message": f"Hello {current_user}"}

@router.post("/login")
def login_user(
    user: UserLogin = Body(...),
    service: UserService = Depends(get_user_service)
):
    token = service.authenticate_user(user.email, user.password)
    if not token:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"access_token": token, "token_type": "bearer"}

@router.get("/healthcheck", response_model=HealthcheckResponse)
def healthcheck():
    return {"status": "ok"}

@router.post("/tasks", response_model=TaskResponse)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    service = TaskService(db)
    service.create_task(task)
