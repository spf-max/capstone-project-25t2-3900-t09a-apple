import pytest
from fastapi.testclient import TestClient
import sys
import os
from io import BytesIO
from sqlalchemy import text

# Ensure import paths are correct
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from main import app
from backend.database.database import Base, engine, SessionLocal

# Recreate tables
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

def setup_module(module):
    db = SessionLocal()
    db.execute(text("DELETE FROM backgrounds"))
    db.execute(text("DELETE FROM rooms"))
    db.execute(text("DELETE FROM users"))
    db.execute(text("""
        INSERT INTO users (id, name, email, password)
        VALUES (1, 'Test User', 'test@example.com', 'fakehashedpassword')
    """))
    db.execute(text("""
        INSERT INTO rooms (id, name, description, category, level, is_active, creator_id)
        VALUES (1, 'Upload Room', 'Room desc', 'theme', 'easy', 1, 1)
    """))
    db.execute(text("""
        INSERT INTO backgrounds (id, room_id, image_path, scene_name)
        VALUES (1, 1, 'uploads/backgrounds/to_delete.jpg', 'Delete Me')
    """))
    db.commit()
    db.close()

    # Create dummy file for deletion
    os.makedirs("uploads/backgrounds", exist_ok=True)
    with open("uploads/backgrounds/to_delete.jpg", "wb") as f:
        f.write(b"dummy image data")

def test_upload_background_success():
    fake_file = BytesIO(b"fake image")
    response = client.post(
        "/api/room/1/background",
        files={"file": ("test.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Scene Preview"}
    )
    assert response.status_code == 200
    body = response.json()
    assert "background_id" in body
    assert body["detail"] == "Uploaded"

def test_upload_background_invalid_room():
    fake_file = BytesIO(b"fake image")
    response = client.post(
        "/api/room/999/background",
        files={"file": ("test.jpg", fake_file, "image/jpeg")},
        data={"scene_name": "Scene Invalid"}
    )
    assert response.status_code == 404
    assert "Room not found" in response.json()["detail"]

def test_delete_background_success():
    response = client.delete("/api/backgrounds/1")
    assert response.status_code == 200
    assert "deleted successfully" in response.json()["detail"].lower()
    assert not os.path.exists("uploads/backgrounds/to_delete.jpg")

def test_delete_background_not_found():
    response = client.delete("/api/backgrounds/999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()