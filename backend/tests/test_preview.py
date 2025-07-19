import pytest
from fastapi.testclient import TestClient
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from main import app
from backend.database.database import Base, engine, SessionLocal

# Reset DB schema
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def setup_module(module):
    db = SessionLocal()

    # Clean DB tables
    db.execute(text("DELETE FROM preview_sessions"))
    db.execute(text("DELETE FROM hotspots"))
    db.execute(text("DELETE FROM backgrounds"))
    db.execute(text("DELETE FROM puzzles"))
    db.execute(text("DELETE FROM rooms"))
    db.execute(text("DELETE FROM users"))
    
    db.execute(text("""
        INSERT INTO users (id, name, email, password)
        VALUES (1, 'Test User', 'test@example.com', 'fakehashedpassword')
    """))
    
    # Insert valid room
    db.execute(text("""
        INSERT INTO rooms (id, name, description, category, level, is_active, creator_id)
        VALUES (1, 'Preview Room', 'A testable room.', 'escape', 'easy', 1, 1)
    """))

    # Insert background
    db.execute(text("""
        INSERT INTO backgrounds (id, room_id, image_path, scene_name)
        VALUES (1, 1, 'uploads/backgrounds/sample.jpg', 'Scene 1')
    """))

    # Insert hotspot
    db.execute(text("""
        INSERT INTO hotspots (id, background_id, x, y, width, height, target_room_id, type)
        VALUES (1, 1, 0.1, 0.2, 0.3, 0.4, 1, "interactive")
    """))

    db.commit()
    db.close()

def test_create_preview_session_success():
    response = client.post("/api/preview/1")
    assert response.status_code == 200
    data = response.json()
    assert "preview_id" in data
    assert data["room_id"] == 1

def test_create_preview_session_invalid_room():
    response = client.post("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Room not found"

def test_get_preview_session_success():
    create_response = client.post("/api/preview/1")
    preview_id = create_response.json()["preview_id"]

    get_response = client.get(f"/api/preview/{preview_id}")
    assert get_response.status_code == 200
    data = get_response.json()
    assert data["room_id"] == 1
    assert data["preview_id"] == preview_id
    assert isinstance(data["scenes"], list)
    assert len(data["scenes"]) > 0
    assert "hotspots" in data["scenes"][0]

def test_preview_error_no_preview_session():
    response = client.get("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Preview session not found"

def test_preview_error_room_not_found():
    db = SessionLocal()
    db.execute(text("INSERT INTO preview_sessions (id, room_id) VALUES (999, 999)"))
    db.commit()
    db.close()

    response = client.get("/api/preview/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Room for preview 999 not found"

# def test_preview_error_no_backgrounds():
#     db = SessionLocal()
#     db.execute(text("INSERT INTO rooms (id, name, description, category, level, is_active) VALUES (2, 'Empty Room', 'No bg', 'escape', 'easy', 1)"))
#     db.execute(text("INSERT INTO preview_sessions (id, room_id) VALUES (2, 2)"))
#     db.commit()
#     db.close()

#     response = client.get("/api/preview/2")
#     assert response.status_code == 404
#     assert response.json()["detail"] == "No backgrounds found for preview"
