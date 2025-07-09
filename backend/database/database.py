from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import Optional
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, JSON
Base = declarative_base()
# Database setup
DATABASE_URL = "sqlite:///./tasks.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # SQLite-specific
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, index=True, nullable=False)
    password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String)
    is_active = Column(Boolean, default=True)
    category    = Column(String, nullable=False)
    level       = Column(String, nullable=False)
    time_limit    = Column(Integer, nullable=False)
    backgrounds   = Column(JSON, default=[])    
    hotspots_by_bg= Column(JSON, default={})    # map bg index

class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True)
    title = Column(String,nullable=False)
    completed = Column(Boolean, default=False)

def create_tables():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class TaskDatabase:
    def __init__(self, db:Session):
        self.db = db
        
    def create_task(self, title:str, completed:bool) -> Task:
        task = Task(title=title, completed=completed)
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task