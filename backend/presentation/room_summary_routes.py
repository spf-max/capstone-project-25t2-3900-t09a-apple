from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.application.schemas import ParticipationProgressUpdate, RoomSummaryOut
from backend.application.service import get_current_user, get_user_service
from backend.database.database import Room, RoomParticipation, get_db
from backend.persistence.repository import RoomParticipationRepository

router = APIRouter()


@router.get("/rooms/{room_id}/summary", response_model=RoomSummaryOut)
def get_room_summary(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter_by(id=room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    participations = (
        db.query(RoomParticipation)
        .filter(
            RoomParticipation.room_id == room_id,
            RoomParticipation.completed_at.isnot(None),
            RoomParticipation.user_id != room.creator_id,
        )
        .all()
    )

    completed_count = len(participations)
    total_success_rate = sum(
        p.success_rate * 100 if p.success_rate <= 1 else p.success_rate
        for p in participations
    )

    total_time_spent = 0
    for p in participations:
        if p.completion_time_seconds is not None:
            total_time_spent += p.completion_time_seconds
        elif p.joined_at and p.completed_at:
            start_time = p.game_started_at or p.joined_at
            total_time_spent += (p.completed_at - start_time).total_seconds()

    avg_success_rate = (
        total_success_rate / completed_count if completed_count > 0 else 0.0
    )
    avg_time_spent = total_time_spent / completed_count if completed_count > 0 else None

    completion_pct = None
    if room.expected_participants and room.expected_participants > 0:
        completion_pct = round((completed_count / room.expected_participants) * 100, 2)

    return RoomSummaryOut(
        room_id=room.id,
        completed_users=completed_count,
        average_success_rate=round(avg_success_rate, 2),
        expected_participants=room.expected_participants,
        completion_percentage=completion_pct,
        average_time_spent=(
            round(avg_time_spent, 2) if avg_time_spent is not None else None
        ),
    )


@router.put("/room-participation/{room_id}/progress")
def update_progress(
    room_id: int,
    data: ParticipationProgressUpdate = Body(...),
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    service=Depends(get_user_service),
):
    user = service.repo.get_user_by_email(user_email)
    repo = RoomParticipationRepository(db)

    updated = repo.update_participation_progress(
        user_id=user.id,
        room_id=room_id,
        attempts=data.attempts,
        puzzles_solved=data.puzzles_solved,
        is_finished=data.is_finished,
        completion_time_seconds=data.completion_time_seconds,
    )

    if data.is_finished and data.completion_time_seconds is not None:
        from backend.application.achievement_service import get_achievement_service

        achievement_service = get_achievement_service(db)

        if data.completion_time_seconds < 300:
            achievement_service.award_achievement(user, "speed_runner")

    return {
        "message": "Progress updated successfully",
        "score": updated.score,
        "success_rate": updated.success_rate,
        "completed_at": updated.completed_at,
        "level": updated.user.level,
        "total_attempts": updated.total_attempts,
        "puzzles_solved": updated.puzzles_solved,
    }
