import os
import shutil
import uuid

from fastapi import HTTPException, UploadFile


class UploadService:
    def __init__(self):
        self.base_dir = "backend/uploads"
        self.paths = {
            "backgrounds": os.path.join(self.base_dir, "backgrounds"),
            "puzzles": os.path.join(self.base_dir, "puzzles"),
            "clues": os.path.join(self.base_dir, "clues"),
            "interactions": os.path.join(self.base_dir, "interactions"),
        }

        for path in self.paths.values():
            os.makedirs(path, exist_ok=True)

    def save_upload(self, file: UploadFile, category: str):
        if category not in self.paths:
            raise HTTPException(status_code=400, detail="Invalid upload category")

        file_ext = os.path.splitext(file.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4()}{file_ext}"
        path = os.path.join(self.paths[category], filename)

        with open(path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        return {
            "image_url": f"http://localhost:8000/uploads/{category}/{filename}",
            "file_path": path,
        }

    def delete_file(self, file_path: str):
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception as e:
                raise HTTPException(
                    status_code=500, detail=f"Failed to delete file: {e}"
                )
