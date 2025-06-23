from sqlalchemy.orm import Session
from backend.database.database import Task, TaskDatabase
from typing import List, Optional

class TaskRepository:
    def __init__(self, db: Session):
        self.db_layer = TaskDatabase(db)
        
    def create_task(self, title: str, completed: bool = False) -> Task:
        if not title or not title.strip():
            raise ValueError("Title can't be nothing")
        return self.db_layer.create_task(title=title, completed=completed)