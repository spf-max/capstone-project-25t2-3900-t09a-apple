from sqlalchemy.orm import Session
from backend.database.database import Task, TaskDatabase, User, SessionLocal, get_db
from typing import List, Optional
from fastapi import Depends

class UserRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_user_by_email(self, email: str):
        return self.db.query(User).filter(User.email == email).first()
    
    def create_user(self, email: str, password: str, name: str):
        user = User(email=email, name=name, password=password)
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user
    
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_user_repository(db: Session = Depends(get_db)):
    return UserRepository(db)

class TaskRepository:
    def __init__(self, db: Session):
        self.db_layer = TaskDatabase(db)
        
    def create_task(self, title: str, completed: bool = False) -> Task:
        if not title or not title.strip():
            raise ValueError("Title can't be nothing")
        return self.db_layer.create_task(title=title, completed=completed)