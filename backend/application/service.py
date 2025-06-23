from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.persistence.repository import TaskRepository, UserRepository, get_user_repository
from backend.application.schemas import UserCreate
from fastapi import Depends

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
        return self.repo.create_user(user.email, user.password)

    def authenticate_user(self, email: str, password: str):
        user = self.repo.get_user_by_email(email)
        if not user:
            return None
        if password != user.password:
            return None
        return user

def get_user_service(repo: UserRepository = Depends(get_user_repository)):
    return UserService(repo)

# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)
    
    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)
        