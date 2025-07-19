from sqlalchemy.orm import Session
from backend.database.database import Task, TaskDatabase, User, SessionLocal, get_db, GameTemplate
from typing import List, Optional
from fastapi import Depends

class UserRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_user_by_email(self, db: Session, email: str):
        return db.query(User).filter(User.email == email).first()
    
    def create_user(self, db: Session, email: str, password: str, name: str):
        user = User(email=email, name=name, password=password)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    
    def update_user_password(self, db: Session, email: str, new_password: str):
        user = self.get_user_by_email(db, email)
        if user:
            user.password = new_password
            db.commit()
            db.refresh(user)
            return user

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def create_game_template(db: Session, name: str, room_id: int, creator_id: int):
    template = GameTemplate(
        name=name,
        room_id=room_id,
        creator_id=creator_id,
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template

def get_templates_by_user(db: Session, user_id: int):
    return db.query(GameTemplate).filter(GameTemplate.creator_id == user_id).all()

def get_template_by_id(db: Session, template_id: int):
    return db.query(GameTemplate).filter(GameTemplate.id == template_id).first()

def get_user_repository(db: Session = Depends(get_db)):
    return UserRepository(db)

class TaskRepository:
    def __init__(self, db: Session):
        self.db_layer = TaskDatabase(db)
        
    def create_task(self, title: str, completed: bool = False) -> Task:
        if not title or not title.strip():
            raise ValueError("Title can't be nothing")
        return self.db_layer.create_task(title=title, completed=completed)