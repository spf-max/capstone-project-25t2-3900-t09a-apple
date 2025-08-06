from fastapi import APIRouter, Depends, File, Form, HTTPException, Path, UploadFile
from sqlalchemy.orm import Session

from backend.application.upload_service import UploadService
from backend.database.database import Background, Room, get_db

router = APIRouter()


# Dependency
def get_upload_service() -> UploadService:
    return UploadService()


@router.post("/upload/background")
def upload_background_temp(
    file: UploadFile = File(...),
    service: UploadService = Depends(get_upload_service),
):
    return service.save_upload(file, "backgrounds")


@router.post("/upload/puzzle-image")
def upload_puzzle_image(
    file: UploadFile = File(...),
    service: UploadService = Depends(get_upload_service),
):
    return service.save_upload(file, "puzzles")


@router.post("/upload/clue-image")
def upload_clue_image(
    file: UploadFile = File(...),
    service: UploadService = Depends(get_upload_service),
):
    return service.save_upload(file, "clues")


@router.post("/upload/interaction-image")
def upload_interaction_image(
    file: UploadFile = File(...),
    service: UploadService = Depends(get_upload_service),
):
    return service.save_upload(file, "interactions")


@router.post("/room/{room_id}/background")
def upload_background(
    room_id: int,
    scene_name: str = Form("Scene"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    service: UploadService = Depends(get_upload_service),
):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    result = service.save_upload(file, "backgrounds")

    background = Background(
        room_id=room_id,
        scene_name=scene_name,
        image_path=result["file_path"],
    )
    db.add(background)
    db.commit()
    db.refresh(background)

    return {
        "detail": "Uploaded",
        "background_id": background.id,
        "image_path": background.image_path,
    }


@router.delete("/backgrounds/{background_id}")
def delete_background(
    background_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
    service: UploadService = Depends(get_upload_service),
):
    background = db.query(Background).filter(Background.id == background_id).first()
    if not background:
        raise HTTPException(
            status_code=404, detail=f"Background {background_id} not found"
        )

    service.delete_file(background.image_path)

    db.delete(background)
    db.commit()
    return {"detail": f"Background {background_id} deleted successfully"}
