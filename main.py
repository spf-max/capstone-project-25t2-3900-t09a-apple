import os

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.database.database import create_tables
from backend.presentation.anonymous_routes import router as anonymous_router
from backend.presentation.editor_routes import router as editor_router
from backend.presentation.preview_routes import router as preview_router
from backend.presentation.room_routes import router as room_router
from backend.presentation.room_summary_routes import router as summary_router
from backend.presentation.template_routes import router as template_router
from backend.presentation.upload_routes import router as upload_router
from backend.presentation.user_routes import router as user_router

app = FastAPI(title="Simple API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers with common /api prefix
app.include_router(user_router, prefix="/api")
app.include_router(room_router, prefix="/api")
app.include_router(template_router, prefix="/api")
app.include_router(preview_router, prefix="/api")
app.include_router(upload_router, prefix="/api")
app.include_router(editor_router, prefix="/api")
app.include_router(anonymous_router, prefix="/api")
app.include_router(summary_router, prefix="/api")

# Mount static files for serving uploaded backgrounds
# Backend saves files to backend/uploads, so we need to serve from there
backend_uploads_path = os.path.join("backend", "uploads")
os.makedirs(backend_uploads_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=backend_uploads_path), name="uploads")

if __name__ == "__main__":
    create_tables()
    uvicorn.run(app, host="0.0.0.0", port=8000)
