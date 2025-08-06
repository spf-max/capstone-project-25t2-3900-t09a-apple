import uuid
from datetime import datetime

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database.database import (
    AnonymousGameSession,
    Background,
    Hotspot,
    Puzzle,
    Room,
    get_db,
)

router = APIRouter()


@router.post("/rooms/{room_id}/anonymous-session")
def create_anonymous_game_session(
    room_id: int, session_data: dict = Body(...), db: Session = Depends(get_db)
):
    """Create an anonymous game session for students without authentication"""
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    # Create a unique session identifier
    session_id = str(uuid.uuid4())

    # Create database record for the anonymous session
    anonymous_session = AnonymousGameSession(
        session_id=session_id,
        room_id=room_id,
        student_name=session_data.get("student_name"),
        started_at=datetime.utcnow(),  # Mark game as started now
    )

    db.add(anonymous_session)
    db.commit()
    db.refresh(anonymous_session)

    return {
        "session_id": session_id,
        "room_id": room_id,
        "room_name": room.name,
        "created_at": anonymous_session.created_at.isoformat(),
    }


@router.get("/anonymous-sessions/{session_id}/results")
def get_anonymous_game_results(session_id: str, db: Session = Depends(get_db)):
    """Get game results for an anonymous session"""
    # Find the anonymous session
    session = (
        db.query(AnonymousGameSession)
        .filter(AnonymousGameSession.session_id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Anonymous session not found")

    # Get room and required puzzle info (same logic as repository.py)
    db.query(Room).filter(Room.id == session.room_id).first()
    puzzle_count = db.query(Puzzle).filter(Puzzle.room_id == session.room_id).count()

    # Find escape hotspot and get required_puzzles value
    escape_hotspot = (
        db.query(Hotspot)
        .join(Background, Hotspot.background_id == Background.id)
        .filter(Background.room_id == session.room_id, Hotspot.type == "escape")
        .first()
    )

    # Use required_puzzles if set, otherwise fall back to total puzzle count
    total_puzzles = (
        escape_hotspot.required_puzzles
        if escape_hotspot and escape_hotspot.required_puzzles
        else puzzle_count
    )

    # If game is not finished yet, return current progress (which might be 0)
    if not session.is_finished:
        return {
            "session_id": session_id,
            "completion_time": 0,
            "puzzles_solved": session.puzzles_solved,
            "total_puzzles": total_puzzles,
            "success_rate": 0,
            "total_attempts": session.total_attempts,
            "score": 0,
            "achievements_earned": [],
        }

    # Return actual game data
    return {
        "session_id": session_id,
        "completion_time": session.completion_time_seconds or 0,
        "puzzles_solved": session.puzzles_solved,
        "total_puzzles": total_puzzles,
        "success_rate": round(session.success_rate, 1),
        "total_attempts": session.total_attempts,
        "score": 1500,  # Could calculate based on performance
        "achievements_earned": (
            [
                {
                    "id": "first_escape",
                    "title": "First Escape",
                    "description": "Complete your first escape room",
                    "icon": "Trophy",
                    "earned": session.is_finished,
                    "rarity": "common",
                    "points": 100,
                }
            ]
            if session.is_finished
            else []
        ),
    }


@router.put("/anonymous-sessions/{session_id}/progress")
def update_anonymous_game_progress(
    session_id: str, progress_data: dict = Body(...), db: Session = Depends(get_db)
):
    """Update progress for an anonymous game session"""
    # Find the anonymous session
    session = (
        db.query(AnonymousGameSession)
        .filter(AnonymousGameSession.session_id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Anonymous session not found")

    # Update progress data
    session.puzzles_solved = progress_data.get("puzzles_solved", session.puzzles_solved)
    session.total_attempts = progress_data.get("total_attempts", session.total_attempts)

    # If the game is finished, calculate completion data
    if progress_data.get("is_finished"):
        session.completed_at = datetime.utcnow()
        session.is_finished = True

        # Calculate completion time if provided
        if progress_data.get("completion_time_seconds"):
            session.completion_time_seconds = progress_data["completion_time_seconds"]
        elif session.started_at:
            # Calculate from start time if not provided
            duration = (session.completed_at - session.started_at).total_seconds()
            session.completion_time_seconds = int(duration)

        # Calculate success rate = puzzles solved / total attempts * 100
        if session.total_attempts > 0:
            calculated_rate = (session.puzzles_solved / session.total_attempts) * 100
            session.success_rate = calculated_rate
        else:
            session.success_rate = 0

    db.commit()
    db.refresh(session)

    return {
        "message": "Progress updated successfully",
        "session_id": session_id,
        "puzzles_solved": session.puzzles_solved,
        "total_attempts": session.total_attempts,
        "is_finished": session.is_finished,
        "completion_time_seconds": session.completion_time_seconds,
    }
