from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.application.schemas import (
    OptionCreate,
    OptionSchema,
    PuzzleCreate,
    PuzzleOut,
)
from backend.database.database import Clue, Hotspot, Interaction, Puzzle

allowed_types = {"multiple_choice", "text", "true_false"}


class EditorService:
    def __init__(self, db: Session):
        self.db = db

    # ---- Puzzles ----
    def validate_puzzle_type(
        self, puzzle_type: str, options: Optional[List[OptionSchema]], answer: str
    ):
        if puzzle_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid puzzle type: {puzzle_type}. Allowed types are: {', '.join(allowed_types)}",
            )

        if puzzle_type in {"multiple_choice", "true_false"}:
            if not options or not isinstance(options, list):
                raise HTTPException(
                    status_code=400,
                    detail="Options must be provided for this puzzle type",
                )
            if answer not in [opt["text"] for opt in options]:
                raise HTTPException(
                    status_code=400, detail="Answer must be one of the options"
                )

        return puzzle_type

    def create_puzzle(self, data: PuzzleCreate) -> PuzzleOut:
        options_with_ids = None
        if data.options is not None:
            parsed_options = [
                opt if isinstance(opt, OptionCreate) else OptionCreate(**opt)
                for opt in data.options
            ]
            options_with_ids = Puzzle.assign_options_id(
                [opt.model_dump() for opt in parsed_options]
            )

        data.options = options_with_ids
        self.validate_puzzle_type(data.type, data.options, data.answer)
        new_puzzle = Puzzle(**data.model_dump())
        self.db.add(new_puzzle)
        self.db.commit()
        self.db.refresh(new_puzzle)
        return new_puzzle

    def get_puzzle(self, puzzle_id: int):
        puzzle = self.db.query(Puzzle).filter_by(id=puzzle_id).first()
        if not puzzle:
            raise HTTPException(404, "Puzzle not found")
        return puzzle

    def update_puzzle(self, puzzle_id: int, data):
        puzzle = self.get_puzzle(puzzle_id)
        update_data = data.model_dump(exclude_unset=True)

        # If updating type or options, re-validate
        new_type = update_data.get("type", puzzle.type)
        new_options = update_data.get("options", puzzle.options)
        new_answer = update_data.get("answer", puzzle.answer)
        self.validate_puzzle_type(new_type, new_options, new_answer)

        for field, value in update_data.items():
            if field == "options" and value is not None:
                value = Puzzle.assign_options_id(value)
            setattr(puzzle, field, value)

        self.db.commit()
        self.db.refresh(puzzle)
        return puzzle

    def delete_puzzle(self, puzzle_id: int):
        puzzle = self.get_puzzle(puzzle_id)
        self.db.delete(puzzle)
        self.db.commit()

    # ---- Clues ----
    def create_clue(self, data):
        clue = Clue(**data.model_dump())
        self.db.add(clue)
        self.db.commit()
        self.db.refresh(clue)
        return clue

    def get_clue(self, clue_id: int):
        clue = self.db.query(Clue).filter_by(id=clue_id).first()
        if not clue:
            raise HTTPException(404, "Clue not found")
        return clue

    def update_clue(self, clue_id: int, data):
        clue = self.get_clue(clue_id)
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(clue, k, v)
        self.db.commit()
        self.db.refresh(clue)
        return clue

    def delete_clue(self, clue_id: int):
        clue = self.get_clue(clue_id)
        self.db.delete(clue)
        self.db.commit()

    # ---- Interactions ----
    def create_interaction(self, data):
        i = Interaction(**data.model_dump())
        self.db.add(i)
        self.db.commit()
        self.db.refresh(i)
        return i

    def get_interaction(self, interaction_id: int):
        i = self.db.query(Interaction).filter_by(id=interaction_id).first()
        if not i:
            raise HTTPException(404, "Interaction not found")
        return i

    def update_interaction(self, interaction_id: int, data):
        i = self.get_interaction(interaction_id)
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(i, k, v)
        self.db.commit()
        self.db.refresh(i)
        return i

    def delete_interaction(self, interaction_id: int):
        i = self.get_interaction(interaction_id)
        self.db.delete(i)
        self.db.commit()

    # ---- Hotspots ----
    def create_hotspots_batch(self, hotspot_data: List[dict]):
        objs = [Hotspot(**h) for h in hotspot_data]
        self.db.add_all(objs)
        self.db.commit()
        return objs

    def update_hotspot(self, hotspot_id: int, data):
        hotspot = self.db.query(Hotspot).filter_by(id=hotspot_id).first()
        if not hotspot:
            raise HTTPException(404, "Hotspot not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(hotspot, k, v)
        self.db.commit()
        self.db.refresh(hotspot)
        return hotspot

    def delete_hotspot(self, hotspot_id: int):
        hotspot = self.db.query(Hotspot).filter_by(id=hotspot_id).first()
        if not hotspot:
            raise HTTPException(404, "Hotspot not found")
        self.db.delete(hotspot)
        self.db.commit()
