from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database.database import Puzzle, Room, get_db
from backend.persistence.repository import PuzzleAttemptRepository, RoomParticipationRepository, TaskRepository, UserRepository, get_participation_repository, get_puzzle_attempt_repository, get_room_repository, get_user_repository, RoomRepository
from backend.application.schemas import UserCreate, UserUpdate, PasswordChange, OptionSchema, RoomCodeValidation
from fastapi import Depends, HTTPException
from jose import JWTError,jwt
from datetime import datetime, timedelta
from fastapi.security import OAuth2PasswordBearer
from typing import List, Optional
import os
from dotenv import load_dotenv
from itsdangerous import URLSafeTimedSerializer
from email.mime.text import MIMEText
import smtplib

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

def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

def get_current_user_id(token: str = Depends(oauth2_scheme), user_repo: UserRepository = Depends(get_user_repository)):
    """get current user ID"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")

        # get id from email
        user = user_repo.get_user_by_email(user_repo.db, email)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        return user.id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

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

class UserService:
    def __init__(self, repo: UserRepository):
        self.repo = repo

    def register_user(self, db: Session, user: UserCreate):
        existing_user = self.repo.get_user_by_email(db, user.email)
        if existing_user:
            raise ValueError("Email already registered")
        new_user = self.repo.create_user(db, user.email, user.password, user.name)
        token = create_access_token(data={"sub": user.email})
        return {"user": new_user, "access_token": token}

    def authenticate_user(self, db: Session, email: str, password: str):
        user = self.repo.get_user_by_email(db, email)
        if not user or password != user.password:
            return None
        token = create_access_token({"sub": user.email})
        return {"access_token": token, "user": user}

    def get_profile(self, db: Session, email: str):
        user = self.repo.get_user_by_email(db, email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user

    # update user name
    def update_profile(self, db: Session, email: str, update: UserUpdate):
        user = self.repo.get_user_by_email(db, email)

        if update.email and update.email != user.email:
            existing_user = self.repo.get_user_by_email(db, update.email)
            if existing_user:
                raise HTTPException(status_code=400, detail="Email already in use")
            user.email = update.email

        if update.name:
            user.name = update.name

        db.commit()
        db.refresh(user)
        return user

    # change user password given the correct old password
    def change_password(self, db: Session, email: str, password_data: PasswordChange):
        user = self.repo.get_user_by_email(db, email)
        if password_data.old_password != user.password:
            raise HTTPException(status_code=400, detail="Old password is incorrect")

        user.password = password_data.new_password
        db.commit()
        db.refresh(user)
        return {"message": "Password updated successfully"}

class RoomService:
    def __init__(self, room_repo: RoomRepository):
        self.room_repo = room_repo

    def create_room(self, name: str, description: str, category: str, level: str, creator_id: int, is_active: bool = True):
        return self.room_repo.create_room(name, description, category, level, creator_id, is_active)

    def generate_share_code(self, room_id: int, creator_id: int) -> dict:
        room = self.room_repo.db.query(Room).filter(
            Room.id == room_id,
            Room.creator_id == creator_id
        ).first()

        if not room:
            raise HTTPException(status_code=404, detail="Room not found or access denied")

        if not room.is_active:
            raise HTTPException(status_code=400, detail="Cannot generate code for inactive room")

        try:
            room_code = self.room_repo.generate_and_set_room_code(room_id)
            return {
                "room_code": room_code,
                "message": "Share code generated successfully",
                "room_id": room_id
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    def get_share_code(self, room_id: int, creator_id: int) -> dict:
        room_code = self.room_repo.get_room_share_code(room_id, creator_id)

        if room_code is None:
            raise HTTPException(status_code=404, detail="Room not found or no share code generated")

        return {
            "room_code": room_code,
            "message": "Share code retrieved successfully",
            "room_id": room_id
        }

    def validate_room_code(self, room_code: str) -> RoomCodeValidation:
        room = self.room_repo.get_room_by_code(room_code)

        if not room:
            return RoomCodeValidation(
                valid=False,
                message="Room code not found"
            )

        if not room.is_active:
            return RoomCodeValidation(
                valid=False,
                message="Room is not active"
            )

        return RoomCodeValidation(
            valid=True,
            room=room,
            message="Room code is valid"
        )

    def get_creator_rooms(self, creator_id: int):
        return self.room_repo.get_rooms_by_creator(creator_id)


class UserRoomService:
    def __init__(self, participation_repo: RoomParticipationRepository, room_repo: RoomRepository):
        self.participation_repo = participation_repo
        self.room_repo = room_repo

    def join_room_by_code(self, user_id: int, room_code: str):
        room = self.room_repo.get_room_by_code(room_code)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        if not room.is_active:
            raise HTTPException(status_code=400, detail="Room is not active")

        try:
            participation = self.participation_repo.join_room(user_id, room.id)
            return {
                "participation": participation,
                "room": room,
                "message": "Successfully joined room"
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

def get_user_service(repo: UserRepository = Depends(get_user_repository)):
    return UserService(repo)

def get_room_service(repo: RoomRepository = Depends(get_room_repository)):
    return RoomService(repo)

def get_user_room_service(
    participation_repo: RoomParticipationRepository = Depends(get_participation_repository),
    room_repo: RoomRepository = Depends(get_room_repository)
):
    return UserRoomService(participation_repo, room_repo)

class PuzzleSubmissionService:
    def __init__(self, db: Session, attempt_repo: PuzzleAttemptRepository):
        self.db = db
        self.attempt_repo = attempt_repo

    def submit_answer(self, user_id: int, puzzle_id: int, student_answer: str) -> dict:

        puzzle = self.db.query(Puzzle).filter(Puzzle.id == puzzle_id).first()
        if not puzzle:
            raise HTTPException(status_code=404, detail="Puzzle not found")

        attempt = self.attempt_repo.get_or_create_attempt(user_id, puzzle_id)

        if attempt.is_solved:
            return {
                "correct": True,
                "attempts": attempt.attempts_count,
                "message": "Already solved!",
                "is_solved": True
            }

        attempt = self.attempt_repo.increment_attempts(attempt)

        is_correct = self._validate_answer(puzzle, student_answer)

        if is_correct:
            attempt = self.attempt_repo.mark_as_solved(attempt)
            return {
                "correct": True,
                "attempts": attempt.attempts_count,
                "message": "Correct! Well done!",
                "is_solved": True
            }
        else:
            return {
                "correct": False,
                "attempts": attempt.attempts_count,
                "message": "Incorrect, please try again.",
                "is_solved": False
            }

    def _validate_answer(self, puzzle: Puzzle, student_answer: str) -> bool:

        if puzzle.type == "multiple_choice":
            if puzzle.options:
                valid_options = [opt['text'] for opt in puzzle.options if isinstance(opt, dict) and 'text' in opt]
                return student_answer in valid_options and student_answer == puzzle.answer
            return student_answer == puzzle.answer

        elif puzzle.type == "true_false":
            student_lower = student_answer.lower().strip()
            correct_lower = puzzle.answer.lower().strip()
            return student_lower in ["true", "false"] and student_lower == correct_lower

        elif puzzle.type == "text":
            correct = str(puzzle.answer).strip().lower()
            student = str(student_answer).strip().lower()
            return correct == student

        else:
            correct = str(puzzle.answer).strip().lower()
            student = str(student_answer).strip().lower()
            return correct == student

def get_puzzle_submission_service(
    db: Session = Depends(get_db),
    attempt_repo: PuzzleAttemptRepository = Depends(get_puzzle_attempt_repository)
):
    return PuzzleSubmissionService(db, attempt_repo)

def validate_puzzle_type(puzzle_type: str, options: Optional[List[OptionSchema]], answer: str):
    if puzzle_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"Invalid puzzle type: {puzzle_type}. Allowed types are: {', '.join(allowed_types)}")

    if puzzle_type in {"multiple_choice", "true_false"}:
        if not options or not isinstance(options, list):
            raise HTTPException(status_code=400, detail="Options must be provided for this puzzle type")
        if answer not in [opt['text'] for opt in options]:
            raise HTTPException(status_code=400, detail="Answer must be one of the options")

    return puzzle_type

def generate_reset_token(email: str):
    return serializer.dumps(email, salt=SALT)

def verify_reset_token(token: str, max_age: int = 3600):
    try:
        return serializer.loads(token, salt=SALT, max_age=max_age)
    except Exception:
        return None

def send_password_reset_email(email: str):
    token = generate_reset_token(email)
    link = f"http://localhost:3000/reset-password?token={token}"
    msg = MIMEText(f"Click to reset your password: {link}")
    msg["Subject"] = "Password Reset"
    msg["From"] = EMAIL_SENDER
    msg["To"] = email

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(EMAIL_SENDER, EMAIL_PASSWORD)
        smtp.send_message(msg)

# Business logic
class TaskService:
    def __init__(self, db: Session):
        self.repo = TaskRepository(db)

    def create_task(self, task_data: TaskCreate) -> TaskResponse:
        task = self.repo.create_task(task_data)
        return TaskResponse.from_orm(task)



