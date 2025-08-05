from typing import List

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.application.room_service import RoomService
from backend.application.schemas import (
    RoomCodeJoin,
    RoomCreate,
    RoomResponse,
    ShareCodeResponse,
)
from backend.application.service import (
    get_current_user_id,
    get_room_service,
    get_user_room_service,
)
from backend.application.user_room_service import UserRoomService
from backend.database.database import get_db

router = APIRouter()


@router.post("/room", response_model=RoomResponse)
def create_room(
    room: RoomCreate = Body(...),
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service),
):
    try:
        new_room = service.create_room(
            name=room.name,
            description=room.description,
            time_limit=room.time_limit,
            category=room.category,
            level=room.level,
            creator_id=current_user_id,
            is_active=room.is_active,
            expected_participants=room.expected_participants,
        )

        if room.backgrounds and len(room.backgrounds) > 0:
            service.create_backgrounds_with_room_id(
                room_id=new_room.id, background_urls=room.backgrounds
            )

        return new_room

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/room/{room_id}/game-data")
def get_room_game_data(
    room_id: int,
    db: Session = Depends(get_db),
    service=Depends(get_room_service),
):
    return service.get_room_game_data(room_id, db)


@router.delete("/room/{room_id}", status_code=status.HTTP_200_OK)
def delete_room(
    room_id: int,
    service: RoomService = Depends(get_room_service),
):
    service.delete_room(room_id)
    return {"detail": "Room is deleted successfully"}


@router.put("/room/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: int,
    room_data: RoomCreate = Body(
        ...
    ),  # Use RoomCreate instead of RoomUpdate to handle backgrounds and hotspots
    service: RoomService = Depends(get_room_service),
):
    return service.update_room(room_id, room_data)


@router.get("/rooms/active", response_model=List[RoomResponse])
def list_active_rooms(service: RoomService = Depends(get_room_service)):
    return service.list_active_rooms()


@router.get("/rooms", response_model=List[RoomResponse])
def list_user_rooms(
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service),
):
    return service.list_user_rooms(current_user_id)


@router.patch("/room/{room_id}/status", response_model=RoomResponse)
def toggle_room_status(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service),
):
    return service.toggle_room_status(room_id, current_user_id)


@router.post("/rooms/{room_id}/share-code", response_model=ShareCodeResponse)
def generate_share_code(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service),
):
    return service.generate_share_code(room_id, current_user_id)


@router.get("/rooms/{room_id}/share-code", response_model=ShareCodeResponse)
def get_share_code(
    room_id: int,
    current_user_id: int = Depends(get_current_user_id),
    service: RoomService = Depends(get_room_service),
):
    return service.get_share_code(room_id, current_user_id)


router.get("/rooms/validate/{room_code}")


def validate_room_code(
    room_code: str,
    service: RoomService = Depends(get_room_service),
):
    try:
        validation_result = service.validate_room_code(room_code)
        room = validation_result["room"]

        return {
            "valid": validation_result["valid"],
            "message": validation_result["message"],
            "room": (
                {
                    "id": room.id,
                    "name": room.name,
                    "description": room.description,
                    "category": room.category,
                    "level": room.level,
                    "is_active": room.is_active,
                    "room_code": room.room_code,
                    "creator_id": room.creator_id,
                    "created_at": (
                        room.created_at.isoformat() if room.created_at else None
                    ),
                    "creator": (
                        {
                            "id": room.creator.id,
                            "email": room.creator.email,
                        }
                        if room.creator
                        else None
                    ),
                }
                if room and validation_result["valid"]
                else None
            ),
        }
    except Exception as e:
        return {"valid": False, "message": f"Error: {str(e)}", "room": None}


@router.post("/rooms/join")
def join_room_with_code(
    join_data: RoomCodeJoin = Body(...),
    current_user_id: int = Depends(get_current_user_id),
    service: UserRoomService = Depends(get_user_room_service),
):
    result = service.join_room_by_code(current_user_id, join_data.room_code)

    return {
        "message": result["message"],
        "room": {
            "id": result["room"].id,
            "name": result["room"].name,
            "description": result["room"].description,
            "category": result["room"].category,
            "level": result["room"].level,
            "room_code": result["room"].room_code,
        },
        "participation": {
            "id": result["participation"].id,
            "joined_at": result["participation"].joined_at,
            "is_active": result["participation"].is_active,
        },
    }
