from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.persistence.repository import TaskRepository, UserRepository, get_user_repository
from backend.application.schemas import UserCreate
from fastapi import Depends, HTTPException
from jose import JWTError,jwt
from datetime import datetime, timedelta
from fastapi.security import OAuth2PasswordBearer

SECRET_KEY = "4f2a7e2be6c4723caaefdb3d6cbb4ed56e0e1e45d8b9cbfe9832cc45f3e7ae3c"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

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
    
    def register_user(self, user: UserCreate):
        existing_user = self.repo.get_user_by_email(user.email)
        if existing_user:
            raise ValueError("Email already registered")
        new_user = self.repo.create_user(user.email, user.password, user.name)
        token = create_access_token(data={"sub": user.email})
        return {"user": new_user, "access_token": token}

    def authenticate_user(self, email: str, password: str):
        user = self.repo.get_user_by_email(email)
        if not user or password != user.password:
            return None
        return create_access_token({"sub": user.email})

def get_user_service(repo: UserRepository = Depends(get_user_repository)):
    return UserService(repo)

# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)
    
    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)
        