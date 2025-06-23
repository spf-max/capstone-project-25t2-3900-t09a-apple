from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.persistence.repository import TaskRepository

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

# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)
    
    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)
        