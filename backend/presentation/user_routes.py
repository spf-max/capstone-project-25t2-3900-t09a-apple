from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from backend.application.achievement_service import get_achievement_service
from backend.application.schemas import (
    GameResultOut,
    PasswordChange,
    PasswordResetConfirm,
    PasswordResetRequest,
    UserAchievementsOut,
    UserCreate,
    UserLogin,
    UserOutput,
    UserUpdate,
)
from backend.application.security import send_password_reset_email, verify_reset_token
from backend.application.service import (
    get_current_user,
    get_current_user_id,
    get_user_service,
)
from backend.database.database import (
    Background,
    Hotspot,
    Puzzle,
    RoomParticipation,
    User,
    get_db,
)

router = APIRouter()


@router.post("/register")
def register_user(
    user: UserCreate, db: Session = Depends(get_db), service=Depends(get_user_service)
):
    return service.register_user(user)


@router.post("/login")
def login_user(
    user: UserLogin, db: Session = Depends(get_db), service=Depends(get_user_service)
):
    return service.authenticate_user(user.email, user.password)


@router.get("/users/profile", response_model=UserOutput)
def get_user_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    service=Depends(get_user_service),
):
    return service.get_profile(current_user)


@router.put("/users/profile", response_model=UserOutput)
def update_user_profile(
    profile_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    service=Depends(get_user_service),
):
    return service.update_profile(current_user, profile_data)


@router.put("/users/change-password")
def change_password(
    password_data: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    service=Depends(get_user_service),
):
    return service.change_password(current_user, password_data)


@router.post("/request-password-reset")
def request_password_reset(
    data: PasswordResetRequest,
    request: Request,
    db: Session = Depends(get_db),
    service=Depends(get_user_service),
):
    user = service.get_user_by_email(data.email)
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Get the host from request headers
    host = request.headers.get("host")
    request_host = f"http://{host}" if host else None
    
    send_password_reset_email(data.email, request_host)
    return {"message": "Password reset email sent."}


@router.post("/reset-password")
def reset_password(
    data: PasswordResetConfirm,
    db: Session = Depends(get_db),
    service=Depends(get_user_service),
):
    email = verify_reset_token(data.token)
    if not email:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    updated_user = service.update_password_by_email(email, data.new_password)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Password updated successfully."}


@router.get("/users/achievements", response_model=UserAchievementsOut)
def get_user_achievements(
    current_user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == current_user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    achievement_service = get_achievement_service(db)
    return achievement_service.get_user_achievements(user)


@router.get("/users/{user_id}/game-result/{participation_id}")
def get_game_result(
    user_id: int,
    participation_id: int,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
    session_puzzles_solved: Optional[int] = None,
    session_attempts: Optional[int] = None,
    session_completion_time: Optional[int] = None,
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    participation = (
        db.query(RoomParticipation)
        .filter(
            RoomParticipation.id == participation_id,
            RoomParticipation.user_id == user_id,
        )
        .first()
    )
    if not participation:
        raise HTTPException(status_code=404, detail="Participation record not found")
    if not participation.completed_at:
        raise HTTPException(status_code=400, detail="Game not completed yet")

    completion_time = participation.completion_time_seconds or 0
    if not completion_time and participation.completed_at:
        start_time = participation.game_started_at or participation.joined_at
        if start_time:
            completion_time = int(
                (participation.completed_at - start_time).total_seconds()
            )

    puzzle_count = (
        db.query(Puzzle).filter(Puzzle.room_id == participation.room_id).count()
    )
    escape_hotspot = (
        db.query(Hotspot)
        .join(Background, Hotspot.background_id == Background.id)
        .filter(Background.room_id == participation.room_id, Hotspot.type == "escape")
        .first()
    )
    total_puzzles_count = (
        escape_hotspot.required_puzzles
        if escape_hotspot and escape_hotspot.required_puzzles
        else puzzle_count
    )

    achievement_service = get_achievement_service(db)
    newly_earned = achievement_service.get_game_result_achievements(user, participation)

    puzzles_solved = session_puzzles_solved or participation.puzzles_solved or 0
    attempts = session_attempts or participation.total_attempts or 0
    display_time = session_completion_time or completion_time
    success_rate = (puzzles_solved / attempts) * 100 if attempts > 0 else 0.0

    return GameResultOut(
        completion_time=display_time,
        puzzles_solved=puzzles_solved,
        total_puzzles=total_puzzles_count,
        attempts=attempts,
        score=participation.score or 0,
        success_rate=success_rate,
        achievements_earned=newly_earned,
    )


@router.post("/users/{user_id}/award-achievement/{achievement_id}")
def award_achievement(
    user_id: int,
    achievement_id: str,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    if user_id != current_user_id:
        raise HTTPException(
            status_code=403, detail="Can only award achievements to yourself"
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    service = get_achievement_service(db)
    awarded = service.award_achievement(user, achievement_id)

    return {
        "message": f"Achievement {achievement_id} processed",
        "newly_awarded": awarded,
        "achievement_id": achievement_id,
    }


@router.get("/users/participation/{room_id}")
def get_user_participation(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    participation = (
        db.query(RoomParticipation)
        .filter(
            RoomParticipation.user_id == current_user_id,
            RoomParticipation.room_id == room_id,
        )
        .first()
    )
    if not participation:
        raise HTTPException(status_code=404, detail="Participation record not found")

    return {
        "id": participation.id,
        "room_id": participation.room_id,
        "user_id": participation.user_id,
        "joined_at": participation.joined_at,
        "completed_at": participation.completed_at,
        "is_active": participation.is_active,
        "total_attempts": participation.total_attempts or 0,
        "puzzles_solved": participation.puzzles_solved or 0,
        "success_rate": participation.success_rate or 0.0,
        "score": participation.score or 0,
    }
