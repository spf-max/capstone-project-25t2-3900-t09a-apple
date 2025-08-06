from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.application.editor_service import EditorService
from backend.application.schemas import (
    ClueCreate,
    ClueOut,
    ClueUpdate,
    HotspotCreate,
    HotspotOut,
    HotspotUpdate,
    InteractionCreate,
    InteractionOut,
    InteractionUpdate,
    PuzzleCreate,
    PuzzleOut,
    PuzzleUpdate,
)
from backend.database.database import Background, Hotspot, get_db

router = APIRouter()


# Dependency
def get_editor_service(db: Session = Depends(get_db)) -> EditorService:
    return EditorService(db)


# ---------------- Puzzles ----------------
@router.post("/puzzles", response_model=PuzzleOut)
def create_puzzle(
    puzzle: PuzzleCreate, service: EditorService = Depends(get_editor_service)
):
    return service.create_puzzle(puzzle)


@router.get("/puzzles/{puzzle_id}", response_model=PuzzleOut)
def get_puzzle(puzzle_id: int, service: EditorService = Depends(get_editor_service)):
    return service.get_puzzle(puzzle_id)


@router.put("/puzzles/{puzzle_id}", response_model=PuzzleOut)
def update_puzzle(
    puzzle_id: int,
    update_data: PuzzleUpdate,
    service: EditorService = Depends(get_editor_service),
):
    return service.update_puzzle(puzzle_id, update_data)


@router.delete("/puzzles/{puzzle_id}")
def delete_puzzle(puzzle_id: int, service: EditorService = Depends(get_editor_service)):
    service.delete_puzzle(puzzle_id)
    return {"detail": f"Puzzle {puzzle_id} deleted successfully"}


# ---------------- Clues ----------------
@router.post("/clues", response_model=ClueOut)
def create_clue(clue: ClueCreate, service: EditorService = Depends(get_editor_service)):
    return service.create_clue(clue)


@router.get("/clues/{clue_id}", response_model=ClueOut)
def get_clue(clue_id: int, service: EditorService = Depends(get_editor_service)):
    return service.get_clue(clue_id)


@router.put("/clues/{clue_id}", response_model=ClueOut)
def update_clue(
    clue_id: int,
    update_data: ClueUpdate,
    service: EditorService = Depends(get_editor_service),
):
    return service.update_clue(clue_id, update_data)


@router.delete("/clues/{clue_id}")
def delete_clue(clue_id: int, service: EditorService = Depends(get_editor_service)):
    service.delete_clue(clue_id)
    return {"detail": f"Clue {clue_id} deleted successfully"}


# ---------------- Interactions ----------------
@router.post("/interactions", response_model=InteractionOut)
def create_interaction(
    interaction: InteractionCreate, service: EditorService = Depends(get_editor_service)
):
    return service.create_interaction(interaction)


@router.get("/interactions/{interaction_id}", response_model=InteractionOut)
def get_interaction(
    interaction_id: int, service: EditorService = Depends(get_editor_service)
):
    return service.get_interaction(interaction_id)


@router.put("/interactions/{interaction_id}", response_model=InteractionOut)
def update_interaction(
    interaction_id: int,
    update_data: InteractionUpdate,
    service: EditorService = Depends(get_editor_service),
):
    return service.update_interaction(interaction_id, update_data)


@router.delete("/interactions/{interaction_id}")
def delete_interaction(
    interaction_id: int, service: EditorService = Depends(get_editor_service)
):
    service.delete_interaction(interaction_id)
    return {"detail": f"Interaction {interaction_id} deleted successfully"}


# ---------------- Hotspots ----------------
@router.post("/hotspots/batch")
def create_hotspots(
    hotspots: List[HotspotCreate], service: EditorService = Depends(get_editor_service)
):
    validated = [h.model_dump() for h in hotspots]
    created = service.create_hotspots_batch(validated)
    return {"detail": "Batch created", "count": len(created)}


@router.put("/hotspots/{hotspot_id}", response_model=HotspotOut)
def update_hotspot(
    hotspot_id: int,
    hotspot_data: HotspotUpdate,
    service: EditorService = Depends(get_editor_service),
):
    return service.update_hotspot(hotspot_id, hotspot_data)


@router.delete("/hotspots/{hotspot_id}")
def delete_hotspot(
    hotspot_id: int, service: EditorService = Depends(get_editor_service)
):
    service.delete_hotspot(hotspot_id)
    return {"detail": f"Hotspot {hotspot_id} deleted"}


# ---------------- Background → Hotspots Viewer ----------------
@router.get("/background/{background_id}/hotspots")
def get_hotspots(background_id: int, db: Session = Depends(get_db)):
    background = db.query(Background).filter(Background.id == background_id).first()
    if not background:
        raise HTTPException(
            status_code=404, detail=f"Background {background_id} not found"
        )

    hotspots = db.query(Hotspot).filter(Hotspot.background_id == background_id).all()
    return [
        {
            "id": h.id,
            "x": h.x,
            "y": h.y,
            "width": h.width,
            "height": h.height,
            "type": h.type,
            "target_room_id": h.target_room_id,
        }
        for h in hotspots
    ]


@router.get("/room/{room_id}/navigation")
def get_room_navigation(room_id: int, db: Session = Depends(get_db)):
    from backend.database.database import Room

    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {room_id} not found")

    backgrounds = db.query(Background).filter(Background.room_id == room_id).all()
    if not backgrounds:
        raise HTTPException(
            status_code=404, detail=f"No backgrounds found for room {room_id}"
        )

    navigation = []
    for bg in backgrounds:
        hotspots = db.query(Hotspot).filter(Hotspot.background_id == bg.id).all()
        navigation.append(
            {
                "scene": bg.scene_name,
                "background_id": bg.id,
                "hotspots": [
                    {
                        "x": h.x,
                        "y": h.y,
                        "width": h.width,
                        "height": h.height,
                        "target_room_id": h.target_room_id,
                    }
                    for h in hotspots
                ],
            }
        )
    return navigation
