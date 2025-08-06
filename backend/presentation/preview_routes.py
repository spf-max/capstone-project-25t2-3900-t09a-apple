from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database.database import (
    Background,
    Clue,
    Hotspot,
    Interaction,
    PreviewSession,
    Puzzle,
    Room,
    get_db,
)

router = APIRouter()


@router.post("/preview/{room_id}")
def create_preview_session(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    preview = PreviewSession(room_id=room_id)
    db.add(preview)
    db.commit()
    db.refresh(preview)
    return {"preview_id": preview.id, "room_id": room_id}


@router.get("/preview/{preview_id}")
def get_preview_data(preview_id: int, db: Session = Depends(get_db)):
    preview = db.query(PreviewSession).filter(PreviewSession.id == preview_id).first()
    if not preview:
        raise HTTPException(status_code=404, detail="Preview session not found")

    room = db.query(Room).filter(Room.id == preview.room_id).first()
    if not room:
        raise HTTPException(
            status_code=404, detail=f"Room for preview {preview_id} not found"
        )

    backgrounds = (
        db.query(Background).filter(Background.room_id == preview.room_id).all()
    )
    if not backgrounds:
        raise HTTPException(status_code=404, detail="No backgrounds found for preview")

    scene_data = []
    for bg in backgrounds:
        hotspots = db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
        scene_data.append(
            {
                "scene": bg.scene_name,
                "image_path": bg.image_path,
                "hotspots": [
                    {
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
                    for h in hotspots
                ],
            }
        )

    puzzles = db.query(Puzzle).filter(Puzzle.room_id == preview.room_id).all()
    clues = db.query(Clue).filter(Clue.room_id == preview.room_id).all()
    interactions = (
        db.query(Interaction).filter(Interaction.room_id == preview.room_id).all()
    )

    return {
        "room_id": preview.room_id,
        "preview_id": preview.id,
        "scenes": scene_data,
        "puzzles": [p.to_dict() for p in puzzles],
        "clues": [c.to_dict() for c in clues],
        "interactions": [i.to_dict() for i in interactions],
    }
