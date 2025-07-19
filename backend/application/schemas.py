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


# Output schema for option
class OptionSchema(BaseModel):
    text: str
    id: str
    
class OptionCreate(BaseModel):
    text: str
    
# Schema for puzzle
class PuzzleBase(BaseModel):
    type: str
    question: str
    options: Optional[List[OptionCreate]] = None
    answer: str

class PuzzleCreate(PuzzleBase):
    room_id: int

class PuzzleUpdate(BaseModel):
    type: Optional[str] = None
    question: Optional[str] = None
    options: Optional[List[OptionCreate]] = None
    answer: Optional[str] = None

# Output schema for puzzle
class PuzzleOut(PuzzleBase):
    id: int
    room_id: int
    options: Optional[List[OptionSchema]] = None  # ✅ include option IDs
    
    class Config:
        orm_mode = True
        
class PasswordResetRequest(BaseModel):
    email: EmailStr
    
class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str
    
class GameTemplateCreate(BaseModel):
    name: str
    room_id: int
    
class GameTemplateOut(BaseModel):
    id: int
    name: str
    creator_id: int
    room_id: int

    class Config:
        orm_mode = True