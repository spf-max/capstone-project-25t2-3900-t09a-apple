from pydantic import BaseModel, EmailStr
from typing import Optional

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