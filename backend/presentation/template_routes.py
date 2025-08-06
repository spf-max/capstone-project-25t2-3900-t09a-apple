from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.application.schemas import (
    GameTemplateCreate,
    GameTemplateOut,
    RoomResponse,
)
from backend.application.service import (
    get_current_user,
    get_game_template_service,
    get_user_service,
)
from backend.database.database import get_db

router = APIRouter()


@router.post("/game-templates", response_model=GameTemplateOut)
def create_game_template(
    data: GameTemplateCreate,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service=Depends(get_user_service),
):
    user = user_service.get_user_by_email(user_email)
    template_service = get_game_template_service(user_service.repo)
    return template_service.save_game_template(data, user.id, db)


@router.get("/game-templates", response_model=List[GameTemplateOut])
def list_game_template(
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service=Depends(get_user_service),
):
    user = user_service.get_user_by_email(user_email)
    template_service = get_game_template_service(user_service.repo)
    return template_service.list_game_templates(user.id, db)


@router.get("/game-templates/{template_id}", response_model=GameTemplateOut)
def get_game_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service=Depends(get_user_service),
):
    user = user_service.get_user_by_email(user_email)
    template_service = get_game_template_service(user_service.repo)
    return template_service.get_game_template_by_id(template_id, user.id, db)


@router.post("/game-templates/{template_id}/load", response_model=RoomResponse)
def load_template_as_room(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service=Depends(get_user_service),
):
    user = user_service.get_user_by_email(user_email)
    template_service = get_game_template_service(user_service.repo)
    return template_service.load_template_into_room(template_id, user.id, db)


@router.delete("/game-templates/{template_id}", status_code=status.HTTP_200_OK)
def delete_game_template(
    template_id: int,
    db: Session = Depends(get_db),
    user_email: str = Depends(get_current_user),
    user_service=Depends(get_user_service),
    template_service=Depends(get_game_template_service),
):
    user = user_service.get_user_by_email(user_email)
    return template_service.delete_game_template(template_id, user.id, db)
