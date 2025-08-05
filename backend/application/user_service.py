from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.application.schemas import (
    PasswordChange,
    UserCreate,
    UserUpdate,
)
from backend.application.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from backend.database.database import User
from backend.persistence.repository import UserRepository


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = UserRepository(db)

    def get_user_by_email(self, email: str):
        return self.repo.get_user_by_email(email)

    def get_user_by_id(self, user_id: int):
        return self.db.query(User).filter(User.id == user_id).first()

    def register_user(self, user_data: UserCreate):
        existing_user = self.repo.get_user_by_email(user_data.email)
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")

        hashed_pwd = hash_password(user_data.password)
        new_user = User(email=user_data.email, name=user_data.name, password=hashed_pwd)

        self.db.add(new_user)
        self.db.commit()
        self.db.refresh(new_user)

        token = create_access_token(data={"sub": new_user.email})
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": new_user,
        }

    def authenticate_user(self, email: str, password: str):
        user = self.repo.get_user_by_email(email)
        if not user or not verify_password(password, user.password):
            raise HTTPException(status_code=401, detail="Invalid credentials")

        token = create_access_token(data={"sub": user.email})
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": user,
        }

    def get_profile(self, current_user_email: str):
        user = self.repo.get_user_by_email(current_user_email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user

    def update_profile(self, current_user_email: str, update_data: UserUpdate):
        user = self.get_user_by_email(current_user_email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        new_email = update_data.email
        if new_email and new_email != user.email:
            if self.repo.get_user_by_email(new_email):
                raise HTTPException(status_code=400, detail="Email already in use")

        for field, value in update_data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)

        self.db.commit()
        self.db.refresh(user)
        return user

    def change_password(self, current_user_email: str, password_data: PasswordChange):
        user = self.repo.get_user_by_email(current_user_email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        if not verify_password(password_data.old_password, user.password):
            raise HTTPException(status_code=400, detail="Incorrect old password")

        user.password = hash_password(password_data.new_password)
        self.db.commit()
        return {"message": "Password changed successfully"}

    def update_password_by_email(self, email: str, new_password: str):
        user = self.repo.get_user_by_email(email)
        if not user:
            return None
        user.password = hash_password(new_password)
        self.db.commit()
        return user
