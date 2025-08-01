import os

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.database.database import create_tables
from backend.presentation.routes import router

app = FastAPI(title="Simple API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")

# Mount static files for serving uploaded backgrounds
# Backend saves files to backend/uploads, so we need to serve from there
backend_uploads_path = os.path.join("backend", "uploads")
os.makedirs(backend_uploads_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=backend_uploads_path), name="uploads")

if __name__ == "__main__":
    create_tables()
    uvicorn.run(app, host="0.0.0.0", port=8000)
