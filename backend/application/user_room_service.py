from datetime import datetime

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.database.database import Room, RoomParticipation


class UserRoomService:
    def __init__(self, db: Session):
        self.db = db

    def join_room_by_code(self, user_id: int, room_code: str):
        room = self.db.query(Room).filter(Room.room_code == room_code).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        if not room.is_active:
            raise HTTPException(status_code=403, detail="Room is not active")

        # Check if the user is already in the room
        participation = (
            self.db.query(RoomParticipation)
            .filter(
                RoomParticipation.room_id == room.id,
                RoomParticipation.user_id == user_id,
            )
            .first()
        )
        if participation:
            return {
                "message": "Already joined",
                "room": room,
                "participation": participation,
            }

        # Create a new participation
        participation = RoomParticipation(
            user_id=user_id,
            room_id=room.id,
            joined_at=datetime.utcnow(),
            is_active=True,
        )
        self.db.add(participation)
        self.db.commit()
        self.db.refresh(participation)

        return {
            "message": "Successfully joined",
            "room": room,
            "participation": participation,
        }
