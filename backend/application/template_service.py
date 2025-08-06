from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.application.schemas import GameTemplateCreate
from backend.database.database import (
    Background,
    Clue,
    GameTemplate,
    Hotspot,
    Interaction,
    Puzzle,
    Room,
    TemplateBackground,
    TemplateClue,
    TemplateHotspot,
    TemplateInteraction,
    TemplatePuzzle,
)


class GameTemplateService:
    def __init__(self, repo):
        self.repo = repo  # usually gives access to get_user_by_email, etc.

    def save_game_template(self, data: GameTemplateCreate, user_id: int, db: Session):
        existing_template = (
            db.query(GameTemplate).filter(GameTemplate.room_id == data.room_id).first()
        )

        if existing_template:
            template = existing_template

            # delete existing template data
            db.query(TemplateHotspot).filter(
                TemplateHotspot.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateBackground).filter(
                TemplateBackground.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplatePuzzle).filter(
                TemplatePuzzle.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateClue).filter(
                TemplateClue.template_id == template.id
            ).delete(synchronize_session=False)
            db.query(TemplateInteraction).filter(
                TemplateInteraction.template_id == template.id
            ).delete(synchronize_session=False)
            db.flush()

            template.name = data.name
            template.description = data.description
            template.category = data.category
            template.level = data.level
            template.time_limit = data.time_limit

        else:
            template = GameTemplate(
                room_id=data.room_id,
                name=data.name,
                description=data.description,
                category=data.category,
                level=data.level,
                time_limit=data.time_limit,
                creator_id=user_id,
            )
            db.add(template)
            db.flush()

        for bg in data.backgrounds:
            new_bg = TemplateBackground(
                template_id=template.id,
                image_path=bg.image_path,
                scene_name=bg.scene_name,
            )
            db.add(new_bg)
            db.flush()

            for hs in bg.hotspots:
                new_hs = TemplateHotspot(
                    template_id=template.id,
                    background_id=new_bg.id,
                    x=hs.x,
                    y=hs.y,
                    width=hs.width,
                    height=hs.height,
                    type=hs.type,
                    tooltip=hs.tooltip,
                    target_room_id=hs.target_room_id,
                    escape_message=hs.escape_message,
                    required_puzzles=hs.required_puzzles,
                )
                db.add(new_hs)
                db.flush()

                if hs.puzzle:
                    new_pz = TemplatePuzzle(
                        template_id=template.id,
                        question=hs.puzzle.question,
                        answer=hs.puzzle.answer,
                        type=hs.puzzle.type,
                        options=hs.puzzle.options,
                        image_path=hs.puzzle.image_path,
                    )
                    db.add(new_pz)
                    db.flush()
                    new_hs.puzzle_id = new_pz.id

                if hs.clue:
                    new_clue = TemplateClue(
                        template_id=template.id,
                        clue_text=hs.clue.clue_text,
                        unlock_time=hs.clue.unlock_time,
                        image_url=hs.clue.image_url,
                    )
                    db.add(new_clue)
                    db.flush()
                    new_hs.clue_id = new_clue.id

                if hs.interaction:
                    new_interaction = TemplateInteraction(
                        template_id=template.id,
                        title=hs.interaction.title,
                        interaction_text=hs.interaction.interaction_text,
                        image_url=hs.interaction.image_url,
                    )
                    db.add(new_interaction)
                    db.flush()
                    new_hs.interaction_id = new_interaction.id

        db.commit()
        return template

    def list_game_templates(self, user_id: int, db: Session):
        return db.query(GameTemplate).filter(GameTemplate.creator_id == user_id).all()

    def get_game_template_by_id(self, template_id: int, user_id: int, db: Session):
        template = (
            db.query(GameTemplate)
            .filter(GameTemplate.id == template_id, GameTemplate.creator_id == user_id)
            .first()
        )

        if not template:
            raise HTTPException(
                status_code=404, detail="Template not found or not owned by user"
            )

        return template

    def delete_game_template(self, template_id: int, user_id: int, db: Session):
        game_template = self.get_game_template_by_id(template_id, user_id, db)
        if not game_template:
            raise HTTPException(status_code=404, detail="Game template not found")

        if game_template.creator_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to delete this template"
            )

        db.delete(game_template)
        db.commit()
        return {"message": "Game template deleted successfully"}

    def load_template_into_room(self, template_id: int, user_id: int, db: Session):
        template = self.get_game_template_by_id(template_id, user_id, db)

        room = Room(
            name=f"{template.name} (Copy)",
            description=f"Room copied from template {template.id}",
            category=template.category,
            level=template.level,
            time_limit=template.time_limit,
            creator_id=user_id,
        )
        db.add(room)
        db.flush()

        background_id_map = {}
        for bg in template.backgrounds:
            new_bg = Background(
                room_id=room.id, image_path=bg.image_path, scene_name=bg.scene_name
            )
            db.add(new_bg)
            db.flush()

            background_id_map[bg.id] = new_bg.id

            for hs in bg.hotspots:
                new_hs = Hotspot(
                    background_id=new_bg.id,
                    x=hs.x,
                    y=hs.y,
                    width=hs.width,
                    height=hs.height,
                    type=hs.type,
                    tooltip=hs.tooltip,
                    target_room_id=background_id_map.get(hs.target_room_id),
                    escape_message=hs.escape_message,
                    required_puzzles=hs.required_puzzles,
                )
                db.add(new_hs)
                db.flush()

                if hs.puzzle:
                    new_pz = Puzzle(
                        room_id=room.id,
                        question=hs.puzzle.question,
                        answer=hs.puzzle.answer,
                        type=hs.puzzle.type,
                        options=hs.puzzle.options,
                        image_path=hs.puzzle.image_path,
                    )
                    new_hs.puzzle = new_pz
                    db.add(new_pz)

                if hs.clue:
                    new_clue = Clue(
                        room_id=room.id,
                        clue_text=hs.clue.clue_text,
                        unlock_time=hs.clue.unlock_time,
                        image_url=hs.clue.image_url,
                    )
                    new_hs.clue = new_clue
                    db.add(new_clue)

                if hs.interaction:
                    new_interaction = Interaction(
                        room_id=room.id,
                        title=hs.interaction.title,
                        interaction_text=hs.interaction.interaction_text,
                        image_url=hs.interaction.image_url,
                    )
                    new_hs.interaction = new_interaction
                    db.add(new_interaction)

        db.commit()
        return room
