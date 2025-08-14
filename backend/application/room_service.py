from typing import List

from fastapi import HTTPException
from sqlalchemy import true
from sqlalchemy.orm import Session

from backend.application.schemas import RoomCreate
from backend.database.database import (
    Background,
    Clue,
    Hotspot,
    Interaction,
    Puzzle,
    Room,
)
from backend.persistence.repository import RoomRepository


class RoomService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = RoomRepository(db)

    def create_room(self, **kwargs) -> Room:
        new_room = Room(**kwargs)
        self.db.add(new_room)
        self.db.commit()
        self.db.refresh(new_room)
        return new_room

    def create_backgrounds_with_room_id(
        self, room_id: int, background_urls: list[str], background_names: dict[str, str]
    ):
        for index, bg_url in enumerate(background_urls):
            if bg_url.startswith("/uploads/backgrounds/") or bg_url.startswith("http://localhost:8000/uploads/backgrounds/"):
                filename = bg_url.split("/")[-1]
                image_path = f"backend/uploads/backgrounds/{filename}"
            else:
                image_path = bg_url
            scene_name = background_names.get(str(index), f"Scene {index+1}")
            new_background = Background(
                room_id=room_id, image_path=image_path, scene_name=scene_name
            )
            self.db.add(new_background)
        self.db.commit()

    def get_room_game_data(self, room_id: int, db: Session) -> dict:
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail=f"Room {room_id} not found")
        if not room.is_active:
            raise HTTPException(status_code=403, detail="Room is not active")

        backgrounds = (
            self.db.query(Background).filter(Background.room_id == room_id).all()
        )

        scenes = []
        for bg in backgrounds:
            hotspots = (
                self.db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
            )
            scenes.append(
                {
                    "scene": bg.scene_name,
                    "background_id": bg.id,
                    "image_path": f"/uploads/{bg.image_path.replace('backend/uploads/', '')}",
                    "hotspots": [self._serialize_hotspot(h) for h in hotspots],
                }
            )

        puzzles = self.db.query(Puzzle).filter(Puzzle.room_id == room_id).all()
        clues = self.db.query(Clue).filter(Clue.room_id == room_id).all()
        interactions = (
            self.db.query(Interaction).filter(Interaction.room_id == room_id).all()
        )

        return {
            "room_id": room.id,
            "room_name": room.name,
            "room_code": room.room_code,
            "category": room.category,
            "level": room.level,
            "description": room.description,
            "time_limit": room.time_limit,
            "scenes": scenes,
            "puzzles": [p.to_dict() for p in puzzles],
            "clues": [c.to_dict() for c in clues],
            "interactions": [i.to_dict() for i in interactions],
        }

    def _serialize_hotspot(self, h: Hotspot) -> dict:
        return {
            "id": h.id,
            "x": h.x,
            "y": h.y,
            "width": h.width,
            "height": h.height,
            "target_room_id": h.target_room_id,
            "type": h.type,
            "tooltip": h.tooltip,
            "puzzle_id": h.puzzle_id,
            "clue_id": h.clue_id,
            "interaction_id": h.interaction_id,
            "required_puzzles": h.required_puzzles,
            "escape_message": h.escape_message,
        }

    def list_active_rooms(self) -> List[Room]:
        return self.db.query(Room).filter(Room.is_active == true()).all()

    def list_user_rooms(self, user_id: int) -> List[Room]:
        return self.db.query(Room).filter(Room.creator_id == user_id).all()

    def toggle_room_status(self, room_id: int, user_id: int) -> Room:
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        if room.creator_id != user_id:
            raise HTTPException(
                status_code=403, detail="Only the creator can toggle room status"
            )

        room.is_active = not room.is_active
        self.db.commit()
        self.db.refresh(room)
        return room

    def delete_room(self, room_id: int) -> None:
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        self.db.delete(room)
        self.db.commit()

    def update_room(self, room_id: int, room_data: RoomCreate) -> Room:
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        room.name = room_data.name
        room.description = room_data.description or ""
        room.is_active = room_data.is_active
        room.category = room_data.category
        room.level = room_data.level
        room.time_limit = room_data.time_limit
        room.expected_participants = room_data.expected_participants

        # Delete and replace backgrounds
        existing_backgrounds = (
            self.db.query(Background).filter(Background.room_id == room_id).all()
        )
        for bg in existing_backgrounds:
            self.db.delete(bg)

        for index, bg_url in enumerate(room_data.backgrounds or []):
            if bg_url.startswith("/uploads/backgrounds/") or bg_url.startswith("http://localhost:8000/uploads/backgrounds/"):
                filename = bg_url.split("/")[-1]
                image_path = f"backend/uploads/backgrounds/{filename}"
            else:
                image_path = bg_url

            scene_name = room_data.background_names.get(
                str(index), f"Scene {index + 1}"
            )
            background = Background(
                room_id=room_id, image_path=image_path, scene_name=scene_name
            )
            self.db.add(background)

        self.db.commit()
        self.db.refresh(room)
        return room

    def generate_share_code(self, room_id: int, creator_id: int) -> dict:
        room = (
            self.db.query(Room)
            .filter(Room.id == room_id, Room.creator_id == creator_id)
            .first()
        )

        if not room:
            raise HTTPException(
                status_code=404, detail="Room not found or access denied"
            )

        if not room.is_active:
            raise HTTPException(
                status_code=400, detail="Cannot generate code for inactive room"
            )

        try:
            room_code = self.repo.generate_and_set_room_code(room_id)
            return {
                "room_code": room_code,
                "message": "Share code generated successfully",
                "room_id": room_id,
            }
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    def get_share_code(self, room_id: int, creator_id: int) -> dict:
        room_code = self.repo.get_room_share_code(room_id, creator_id)

        if room_code is None:
            raise HTTPException(
                status_code=404, detail="Room not found or no share code generated"
            )

        return {
            "room_code": room_code,
            "message": "Share code retrieved successfully",
            "room_id": room_id,
        }

    def validate_room_code(self, room_code: str) -> dict:
        room = self.repo.get_room_by_code(room_code)

        if not room:
            return {"valid": False, "message": "Room code not found", "room": None}

        if not room.is_active:
            return {"valid": False, "message": "Room is not active", "room": None}

        return {"valid": True, "room": room, "message": "Room code is valid"}
