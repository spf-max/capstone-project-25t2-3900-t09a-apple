import os

from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from itsdangerous import URLSafeTimedSerializer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from backend.application.room_service import RoomService
from backend.application.template_service import GameTemplateService
from backend.application.user_service import UserService
from backend.database.database import (
    get_db,
)
from backend.persistence.repository import (
    RoomParticipationRepository,
    RoomRepository,
    UserRepository,
    get_participation_repository,
    get_room_repository,
    get_user_repository,
)

load_dotenv()

EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
SECRET_KEY = os.getenv("SECRET_KEY")
SALT = "reset-password-salt"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
serializer = URLSafeTimedSerializer(SECRET_KEY)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

allowed_types = {"multiple_choice", "text", "true_false"}


def get_user_service(db: Session = Depends(get_db)) -> UserService:
    from backend.application.user_service import UserService

    return UserService(db)


def get_room_service(db: Session = Depends(get_db)) -> RoomService:
    return RoomService(db)


def get_game_template_service(db: Session = Depends(get_db)):
    return GameTemplateService(db)


def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def get_current_user_id(
    token: str = Depends(oauth2_scheme),
    user_repo: UserRepository = Depends(get_user_repository),
):
    """get current user ID"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")

        # get id from email
        user = user_repo.get_user_by_email(email)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        return user.id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


class UserRoomService:
    def __init__(
        self, participation_repo: RoomParticipationRepository, room_repo: RoomRepository
    ):
        self.participation_repo = participation_repo
        self.room_repo = room_repo

    def join_room_by_code(self, user_id: int, room_code: str):
        room = self.room_repo.get_room_by_code(room_code)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        if not room.is_active:
            raise HTTPException(status_code=400, detail="Room is not active")

        # Prevent creators from joining their own games
        if room.creator_id == user_id:
            raise HTTPException(
                status_code=403, detail="Game creators cannot join their own games"
            )

        try:
            participation = self.participation_repo.join_room(user_id, room.id)
            return {
                "participation": participation,
                "room": room,
                "message": "Successfully joined room",
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))


def get_user_room_service(
    participation_repo: RoomParticipationRepository = Depends(
        get_participation_repository
    ),
    room_repo: RoomRepository = Depends(get_room_repository),
):
    return UserRoomService(participation_repo, room_repo)
