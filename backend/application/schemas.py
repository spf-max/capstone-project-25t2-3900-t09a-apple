from pydantic import BaseModel, EmailStr
from typing import Optional, List

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    email: EmailStr

class RoomCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    level: str
    is_active: Optional[bool] = True

class RoomResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    category: str
    level: str
    is_active: bool

class RoomUpdate(BaseModel):
    name: Optional[str]
    description: Optional[str]
    category: Optional[str]
    level: Optional[str]
    is_active: Optional[bool]

    class Config:
        orm_mode = True

# Input schema for updating user profile
class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None

# Output schema for updating user profile
class UserOutput(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        orm_mode = True

# Schema for password change
class PasswordChange(BaseModel):
    old_password: str
    new_password: str
    
# Schema for puzzle
class PuzzleBase(BaseModel):
    type: str
    question: str
    options: Optional[List[str]] = None
    answer: str

class PuzzleCreate(PuzzleBase):
    room_id: int

class PuzzleUpdate(BaseModel):
    type: Optional[str] = None
    question: Optional[str] = None
    options: Optional[List[str]] = None
    answer: Optional[str] = None

# Output schema for puzzle
class PuzzleOut(PuzzleBase):
    id: int
    room_id: int

    class Config:
        orm_mode = True